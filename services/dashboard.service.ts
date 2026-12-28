import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getDateStringInTimezone,
  getMonthStringInTimezone,
} from "@/lib/date";
import { listHabitsWithStats } from "@/services/habits.service";
import type {
  CalendarEvent,
  DashboardSummary,
  Goal,
  Note,
  Profile,
  Task,
  Transaction,
} from "@/types/database";

function shiftDateStr(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

export async function getDashboardSummary(
  supabase: SupabaseClient,
  userId: string
): Promise<DashboardSummary> {
  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  const profile = (profileData as Profile | null) ?? null;
  const timeZone = profile?.timezone || "Asia/Kolkata";
  const currency = profile?.currency || "INR";
  const todayStr = getDateStringInTimezone(new Date(), timeZone);
  const currentMonth = getMonthStringInTimezone(new Date(), timeZone);
  const nowIso = new Date().toISOString();

  const [
    { data: tasksData },
    { data: eventsData },
    { data: goalsData },
    { data: txData },
    { data: notesData },
    habitsWithStats,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("events")
      .select("*")
      .eq("user_id", userId)
      .gte("end_time", nowIso)
      .order("start_time", { ascending: true })
      .limit(6),
    supabase.from("goals").select("*").eq("user_id", userId),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .gte("transaction_date", `${currentMonth}-01`)
      .order("transaction_date", { ascending: false }),
    supabase
      .from("notes")
      .select("id, title, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(5),
    listHabitsWithStats(supabase, userId, timeZone),
  ]);

  const tasks = (tasksData ?? []) as Task[];
  const upcomingEvents = (eventsData ?? []) as CalendarEvent[];
  const goals = (goalsData ?? []) as Goal[];
  const transactions = ((txData ?? []) as Transaction[]).map((t) => ({
    ...t,
    amount: Number(t.amount),
  }));
  const notes = (notesData ?? []) as Pick<Note, "id" | "title" | "updated_at">[];

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const activeGoals = goals.filter((g) => g.status === "active").length;

  const monthlyExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const monthlyIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const habitStreak = habitsWithStats.reduce(
    (max, h) => Math.max(max, h.currentStreak),
    0
  );

  // Productivity score blends task completion rate (50%), habit consistency today/week (30%), and goal momentum (20%)
  const taskRatio = totalTasks > 0 ? completedTasks / totalTasks : 0;
  const activeHabits = habitsWithStats.filter((h) => h.is_active);
  const habitRatio =
    activeHabits.length > 0
      ? activeHabits.reduce((sum, h) => sum + h.completionRate / 100, 0) /
        activeHabits.length
      : 0;
  const goalRatio =
    goals.length > 0
      ? goals.reduce((sum, g) => sum + g.progress / 100, 0) / goals.length
      : 0;
  const productivityScore =
    totalTasks + activeHabits.length + goals.length === 0
      ? 0
      : Math.min(
          100,
          Math.round(taskRatio * 50 + habitRatio * 30 + goalRatio * 20)
        );

  const todayTasks = tasks
    .filter((t) => {
      if (t.status === "cancelled") return false;
      if (!t.due_date) return t.status !== "completed";
      return getDateStringInTimezone(new Date(t.due_date), timeZone) <= todayStr;
    })
    .slice(0, 8);

  // Weekly productivity (last 7 days)
  const weeklyProductivity: DashboardSummary["weeklyProductivity"] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dayDate = shiftDateStr(todayStr, -i);
    const label = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: "UTC",
    }).format(new Date(`${dayDate}T12:00:00Z`));

    const tasksDoneThatDay = tasks.filter(
      (t) =>
        t.status === "completed" &&
        t.completed_at &&
        getDateStringInTimezone(new Date(t.completed_at), timeZone) === dayDate
    ).length;

    const habitsDoneThatDay = habitsWithStats.reduce((count, h) => {
      return (
        count +
        (h.logs.some((l) => l.completed && l.log_date === dayDate) ? 1 : 0)
      );
    }, 0);

    const score = Math.min(100, tasksDoneThatDay * 18 + habitsDoneThatDay * 15);
    weeklyProductivity.push({
      day: label,
      date: dayDate,
      tasksCompleted: tasksDoneThatDay,
      habitsCompleted: habitsDoneThatDay,
      score,
    });
  }

  // Recent activities across modules
  const recentActivities: DashboardSummary["recentActivities"] = [
    ...tasks.slice(0, 4).map((t) => ({
      id: `task-${t.id}`,
      type: "task" as const,
      title: t.status === "completed" ? `Completed: ${t.title}` : `Task: ${t.title}`,
      subtitle: `${t.category} • ${t.priority} priority`,
      timestamp: t.updated_at,
    })),
    ...transactions.slice(0, 3).map((tx) => ({
      id: `tx-${tx.id}`,
      type: "transaction" as const,
      title: `${tx.type === "income" ? "+" : "-"}${tx.amount} ${tx.currency} • ${tx.description}`,
      subtitle: tx.category,
      timestamp: tx.created_at,
    })),
    ...notes.slice(0, 3).map((n) => ({
      id: `note-${n.id}`,
      type: "note" as const,
      title: `Note updated: ${n.title}`,
      subtitle: "Knowledge base",
      timestamp: n.updated_at,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, 7);

  return {
    profile,
    metrics: {
      totalTasks,
      completedTasks,
      activeGoals,
      monthlyExpenses,
      monthlyIncome,
      habitStreak,
      productivityScore,
    },
    todayTasks,
    upcomingEvents,
    recentActivities,
    weeklyProductivity,
    currency,
    timezone: timeZone,
  };
}
