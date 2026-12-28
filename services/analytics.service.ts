import type { SupabaseClient } from "@supabase/supabase-js";
import { getDateStringInTimezone } from "@/lib/date";
import { listHabitsWithStats } from "@/services/habits.service";
import type { Budget, Goal, Profile, Task, Transaction } from "@/types/database";

function shiftDateStr(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

export async function getAnalyticsData(
  supabase: SupabaseClient,
  userId: string
) {
  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  const profile = (profileData as Profile | null) ?? null;
  const timeZone = profile?.timezone || "Asia/Kolkata";
  const currency = profile?.currency || "INR";
  const todayStr = getDateStringInTimezone(new Date(), timeZone);

  const [
    { data: tasksData },
    { data: goalsData },
    { data: txData },
    { data: budgetsData },
    habits,
  ] = await Promise.all([
    supabase.from("tasks").select("*").eq("user_id", userId),
    supabase.from("goals").select("*").eq("user_id", userId),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("transaction_date", { ascending: true }),
    supabase.from("budgets").select("*").eq("user_id", userId),
    listHabitsWithStats(supabase, userId, timeZone),
  ]);

  const tasks = (tasksData ?? []) as Task[];
  const goals = (goalsData ?? []) as Goal[];
  const transactions = ((txData ?? []) as Transaction[]).map((t) => ({
    ...t,
    amount: Number(t.amount),
  }));
  const budgets = ((budgetsData ?? []) as Budget[]).map((b) => ({
    ...b,
    amount_limit: Number(b.amount_limit),
    current_saved: Number(b.current_saved),
  }));

  // Daily (last 14 days) productivity
  const dailyProductivity = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = shiftDateStr(todayStr, -i);
    const label = d.slice(5);
    const completed = tasks.filter(
      (t) =>
        t.status === "completed" &&
        t.completed_at &&
        getDateStringInTimezone(new Date(t.completed_at), timeZone) === d
    ).length;
    const habitHits = habits.reduce(
      (acc, h) =>
        acc + (h.logs.some((l) => l.completed && l.log_date === d) ? 1 : 0),
      0
    );
    dailyProductivity.push({
      date: label,
      tasks: completed,
      habits: habitHits,
      score: Math.min(100, completed * 18 + habitHits * 15),
    });
  }

  // Weekly productivity (last 6 weeks)
  const weeklyProductivity = [];
  for (let w = 5; w >= 0; w -= 1) {
    const endD = shiftDateStr(todayStr, -w * 7);
    const startD = shiftDateStr(endD, -6);
    const completed = tasks.filter((t) => {
      if (t.status !== "completed" || !t.completed_at) return false;
      const dt = getDateStringInTimezone(new Date(t.completed_at), timeZone);
      return dt >= startD && dt <= endD;
    }).length;
    const habitHits = habits.reduce(
      (acc, h) =>
        acc +
        h.logs.filter(
          (l) => l.completed && l.log_date >= startD && l.log_date <= endD
        ).length,
      0
    );
    weeklyProductivity.push({
      week: `W-${w === 0 ? "Now" : w}`,
      tasks: completed,
      habits: habitHits,
    });
  }

  // Monthly productivity & cashflow (last 6 months)
  const monthlyTrends = [];
  const baseDate = new Date();
  for (let m = 5; m >= 0; m -= 1) {
    const dt = new Date(
      Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() - m, 1)
    );
    const monthKey = dt.toISOString().slice(0, 7);
    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      timeZone: "UTC",
    }).format(dt);

    const monthTasks = tasks.filter(
      (t) =>
        t.status === "completed" &&
        t.completed_at &&
        getDateStringInTimezone(new Date(t.completed_at), timeZone).startsWith(
          monthKey
        )
    ).length;

    const monthIncome = transactions
      .filter(
        (t) => t.type === "income" && t.transaction_date.startsWith(monthKey)
      )
      .reduce((sum, t) => sum + t.amount, 0);

    const monthExpense = transactions
      .filter(
        (t) => t.type === "expense" && t.transaction_date.startsWith(monthKey)
      )
      .reduce((sum, t) => sum + t.amount, 0);

    monthlyTrends.push({
      month: label,
      monthKey,
      tasksCompleted: monthTasks,
      income: monthIncome,
      expense: monthExpense,
      netSavings: monthIncome - monthExpense,
    });
  }

  // Task completion breakdown by status & priority
  const taskStats = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "todo").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
    cancelled: tasks.filter((t) => t.status === "cancelled").length,
    byPriority: ["urgent", "high", "medium", "low"].map((p) => ({
      priority: p,
      count: tasks.filter((t) => t.priority === p).length,
    })),
  };

  // Expense breakdown by category
  const expenseByCategoryMap = new Map<string, number>();
  for (const t of transactions) {
    if (t.type === "expense") {
      expenseByCategoryMap.set(
        t.category,
        (expenseByCategoryMap.get(t.category) ?? 0) + t.amount
      );
    }
  }
  const expenseBreakdown = Array.from(expenseByCategoryMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  // Goal progress
  const goalProgress = goals.map((g) => ({
    title: g.title.length > 24 ? `${g.title.slice(0, 24)}…` : g.title,
    progress: g.progress,
    status: g.status,
    category: g.category,
  }));

  // Habit consistency
  const habitConsistency = habits.map((h) => ({
    title: h.title.length > 22 ? `${h.title.slice(0, 22)}…` : h.title,
    rate: h.completionRate,
    streak: h.currentStreak,
  }));

  // Savings progress
  const savingsProgress = budgets
    .filter((b) => b.kind === "savings_goal")
    .map((b) => ({
      name: b.name,
      saved: b.current_saved,
      target: b.amount_limit,
      percent: Math.min(100, Math.round((b.current_saved / b.amount_limit) * 100)),
    }));

  return {
    currency,
    timezone: timeZone,
    dailyProductivity,
    weeklyProductivity,
    monthlyTrends,
    taskStats,
    expenseBreakdown,
    goalProgress,
    habitConsistency,
    savingsProgress,
  };
}
