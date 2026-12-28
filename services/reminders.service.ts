import type { SupabaseClient } from "@supabase/supabase-js";
import type { Reminder } from "@/types/database";

export async function listReminders(
  supabase: SupabaseClient,
  userId: string
): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from("reminders")
    .select("*")
    .eq("user_id", userId)
    .eq("is_dismissed", false)
    .order("remind_at", { ascending: true })
    .limit(30);

  if (error) throw new Error(error.message);
  return (data ?? []) as Reminder[];
}

export async function createReminder(
  supabase: SupabaseClient,
  userId: string,
  payload: Partial<Reminder>
): Promise<Reminder> {
  const { data, error } = await supabase
    .from("reminders")
    .insert({
      user_id: userId,
      title: payload.title,
      message: payload.message ?? "",
      remind_at: payload.remind_at,
      source_type: payload.source_type ?? "custom",
      source_id: payload.source_id ?? null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Reminder;
}
