import type { SupabaseClient } from "@supabase/supabase-js";
import type { CalendarEvent } from "@/types/database";

export async function listEvents(
  supabase: SupabaseClient,
  userId: string,
  options?: { from?: string; to?: string }
): Promise<CalendarEvent[]> {
  let query = supabase
    .from("events")
    .select("*")
    .eq("user_id", userId)
    .order("start_time", { ascending: true });

  if (options?.from) {
    query = query.gte("end_time", options.from);
  }
  if (options?.to) {
    query = query.lte("start_time", options.to);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as CalendarEvent[];
}

export async function createEvent(
  supabase: SupabaseClient,
  userId: string,
  payload: Partial<CalendarEvent>
): Promise<CalendarEvent> {
  const { data, error } = await supabase
    .from("events")
    .insert({
      user_id: userId,
      title: payload.title,
      description: payload.description ?? "",
      start_time: payload.start_time,
      end_time: payload.end_time,
      all_day: payload.all_day ?? false,
      location: payload.location ?? "",
      category: payload.category ?? "Personal",
      color: payload.color ?? "#7c3aed",
      reminder_minutes: payload.reminder_minutes ?? 15,
      task_id: payload.task_id ?? null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  const event = data as CalendarEvent;
  if (event.reminder_minutes > 0) {
    const remindAt = new Date(
      new Date(event.start_time).getTime() - event.reminder_minutes * 60_000
    ).toISOString();

    await supabase.from("reminders").insert({
      user_id: userId,
      title: `Upcoming: ${event.title}`,
      message: `Starts in ${event.reminder_minutes} minutes${event.location ? ` at ${event.location}` : ""}`,
      remind_at: remindAt,
      source_type: "event",
      source_id: event.id,
    });
  }

  return event;
}

export async function updateEvent(
  supabase: SupabaseClient,
  userId: string,
  eventId: string,
  updates: Partial<CalendarEvent>
): Promise<CalendarEvent> {
  const { data, error } = await supabase
    .from("events")
    .update(updates)
    .eq("id", eventId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as CalendarEvent;
}

export async function deleteEvent(
  supabase: SupabaseClient,
  userId: string,
  eventId: string
): Promise<void> {
  const { error } = await supabase
    .from("events")
    .delete()
    .eq("id", eventId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}
