import type { SupabaseClient } from "@supabase/supabase-js";
import { getDateStringInTimezone, getMonthStringInTimezone } from "@/lib/date";
import { listHabitsWithStats } from "@/services/habits.service";

export async function buildUserLifeOSContext(
  supabase: SupabaseClient,
  userId: string
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, timezone, currency")
    .eq("id", userId)
    .maybeSingle();

  const timeZone = profile?.timezone || "Asia/Kolkata";
  const currency = profile?.currency || "INR";
  const today = getDateStringInTimezone(new Date(), timeZone);
  const currentMonth = getMonthStringInTimezone(new Date(), timeZone);

  const [
    { data: tasks },
    { data: events },
    { data: goals },
    { data: transactions },
    { data: budgets },
    { data: notes },
    habits,
  ] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, status, priority, category, due_date, estimated_minutes")
      .eq("user_id", userId)
      .order("due_date", { ascending: true })
      .limit(25),
    supabase
      .from("events")
      .select("id, title, start_time, end_time, category, location")
      .eq("user_id", userId)
      .gte("end_time", new Date().toISOString())
      .order("start_time", { ascending: true })
      .limit(15),
    supabase
      .from("goals")
      .select("id, title, category, status, progress, target_date")
      .eq("user_id", userId)
      .limit(12),
    supabase
      .from("transactions")
      .select("type, amount, category, description, transaction_date")
      .eq("user_id", userId)
      .gte("transaction_date", `${currentMonth}-01`)
      .order("transaction_date", { ascending: false })
      .limit(30),
    supabase
      .from("budgets")
      .select("kind, name, category, amount_limit, current_saved, month")
      .eq("user_id", userId)
      .limit(15),
    supabase
      .from("notes")
      .select("id, title, category, updated_at")
      .eq("user_id", userId)
      .eq("is_archived", false)
      .order("updated_at", { ascending: false })
      .limit(10),
    listHabitsWithStats(supabase, userId, timeZone),
  ]);

  return {
    userName: profile?.full_name || "User",
    timezone: timeZone,
    currency,
    todayDate: today,
    currentIsoNow: new Date().toISOString(),
    tasks: tasks ?? [],
    upcomingEvents: events ?? [],
    goals: goals ?? [],
    habits: habits.map((h) => ({
      id: h.id,
      title: h.title,
      category: h.category,
      currentStreak: h.currentStreak,
      completionRate: h.completionRate,
      completedToday: h.completedToday,
    })),
    monthlyTransactions: (transactions ?? []).map((t) => ({
      ...t,
      amount: Number(t.amount),
    })),
    budgets: (budgets ?? []).map((b) => ({
      ...b,
      amount_limit: Number(b.amount_limit),
      current_saved: Number(b.current_saved),
    })),
    recentNotes: notes ?? [],
  };
}
