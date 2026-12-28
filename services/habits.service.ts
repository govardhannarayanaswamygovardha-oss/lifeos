import type { SupabaseClient } from "@supabase/supabase-js";
import { getDateStringInTimezone } from "@/lib/date";
import type { Habit, HabitLog, HabitWithStats } from "@/types/database";

function shiftDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function computeHabitStats(
  habit: Habit,
  logs: HabitLog[],
  todayStr: string
): HabitWithStats {
  const completedSet = new Set(
    logs.filter((l) => l.completed).map((l) => l.log_date)
  );

  const completedToday = completedSet.has(todayStr);

  // Current streak: count backwards from today (or yesterday if not yet done today)
  let currentStreak = 0;
  let cursor = completedToday ? todayStr : shiftDateString(todayStr, -1);
  while (completedSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateString(cursor, -1);
  }

  // Longest streak across all logged dates
  const sortedDates = Array.from(completedSet).sort();
  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sortedDates) {
    if (prev && shiftDateString(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  // Last 30 days completion percentage
  let last30Completed = 0;
  for (let i = 0; i < 30; i += 1) {
    if (completedSet.has(shiftDateString(todayStr, -i))) {
      last30Completed += 1;
    }
  }
  const completionRate = Math.round((last30Completed / 30) * 100);

  // Last 7 days count
  let weeklyCount = 0;
  for (let i = 0; i < 7; i += 1) {
    if (completedSet.has(shiftDateString(todayStr, -i))) {
      weeklyCount += 1;
    }
  }

  return {
    ...habit,
    logs,
    currentStreak,
    longestStreak,
    completionRate,
    weeklyCount,
    completedToday,
  };
}

export async function listHabitsWithStats(
  supabase: SupabaseClient,
  userId: string,
  timeZone = "Asia/Kolkata"
): Promise<HabitWithStats[]> {
  const todayStr = getDateStringInTimezone(new Date(), timeZone);
  const sinceDate = shiftDateString(todayStr, -180);

  const [{ data: habits, error: habitsErr }, { data: logs, error: logsErr }] =
    await Promise.all([
      supabase
        .from("habits")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("habit_logs")
        .select("*")
        .eq("user_id", userId)
        .gte("log_date", sinceDate)
        .order("log_date", { ascending: false }),
    ]);

  if (habitsErr) throw new Error(habitsErr.message);
  if (logsErr) throw new Error(logsErr.message);

  const byHabit = new Map<string, HabitLog[]>();
  for (const log of (logs ?? []) as HabitLog[]) {
    const arr = byHabit.get(log.habit_id) ?? [];
    arr.push(log);
    byHabit.set(log.habit_id, arr);
  }

  return ((habits ?? []) as Habit[]).map((h) =>
    computeHabitStats(h, byHabit.get(h.id) ?? [], todayStr)
  );
}

export async function createHabit(
  supabase: SupabaseClient,
  userId: string,
  payload: Partial<Habit>
): Promise<Habit> {
  const { data, error } = await supabase
    .from("habits")
    .insert({
      user_id: userId,
      title: payload.title,
      description: payload.description ?? "",
      category: payload.category ?? "Health",
      frequency: payload.frequency ?? "daily",
      target_per_week: payload.target_per_week ?? 7,
      color: payload.color ?? "#8b5cf6",
      icon: payload.icon ?? "flame",
      is_active: payload.is_active ?? true,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Habit;
}

export async function toggleHabitLog(
  supabase: SupabaseClient,
  userId: string,
  habitId: string,
  logDate: string,
  completed: boolean,
  notes = ""
): Promise<HabitLog | null> {
  // Verify habit belongs to user
  const { data: habit, error: habitErr } = await supabase
    .from("habits")
    .select("id")
    .eq("id", habitId)
    .eq("user_id", userId)
    .single();

  if (habitErr || !habit) throw new Error("Habit not found");

  if (!completed) {
    const { error } = await supabase
      .from("habit_logs")
      .delete()
      .eq("habit_id", habitId)
      .eq("user_id", userId)
      .eq("log_date", logDate);
    if (error) throw new Error(error.message);
    return null;
  }

  const { data, error } = await supabase
    .from("habit_logs")
    .upsert(
      {
        habit_id: habitId,
        user_id: userId,
        log_date: logDate,
        completed: true,
        notes,
      },
      { onConflict: "habit_id,log_date" }
    )
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as HabitLog;
}
