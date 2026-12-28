import type { SupabaseClient } from "@supabase/supabase-js";
import type { RecurrenceRule, Task } from "@/types/database";

function nextRecurrenceDate(
  baseIso: string | null,
  rule: RecurrenceRule | null
): string | null {
  if (!rule) return null;
  const base = baseIso ? new Date(baseIso) : new Date();
  const next = new Date(base);

  if (rule === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (rule === "weekdays") {
    do {
      next.setDate(next.getDate() + 1);
    } while (next.getDay() === 0 || next.getDay() === 6);
  } else if (rule === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (rule === "monthly") {
    next.setMonth(next.getMonth() + 1);
  }
  return next.toISOString();
}

export async function listTasks(
  supabase: SupabaseClient,
  userId: string
): Promise<Task[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Task[];
}

export async function createTask(
  supabase: SupabaseClient,
  userId: string,
  payload: Partial<Task>
): Promise<Task> {
  const insertData = {
    user_id: userId,
    title: payload.title,
    description: payload.description ?? "",
    status: payload.status ?? "todo",
    priority: payload.priority ?? "medium",
    category: payload.category ?? "General",
    due_date: payload.due_date ?? null,
    is_recurring: payload.is_recurring ?? false,
    recurrence_rule: payload.is_recurring ? payload.recurrence_rule ?? "daily" : null,
    estimated_minutes: payload.estimated_minutes ?? null,
    completed_at:
      payload.status === "completed" ? new Date().toISOString() : null,
  };

  const { data, error } = await supabase
    .from("tasks")
    .insert(insertData)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Task;
}

export async function updateTask(
  supabase: SupabaseClient,
  userId: string,
  taskId: string,
  updates: Partial<Task>
): Promise<{ task: Task; spawnedNextTask: Task | null }> {
  const { data: existing, error: fetchError } = await supabase
    .from("tasks")
    .select("*")
    .eq("id", taskId)
    .eq("user_id", userId)
    .single();

  if (fetchError || !existing) {
    throw new Error("Task not found");
  }

  const prev = existing as Task;
  const nextStatus = updates.status ?? prev.status;
  const completedAt =
    nextStatus === "completed" && prev.status !== "completed"
      ? new Date().toISOString()
      : nextStatus !== "completed"
      ? null
      : prev.completed_at;

  const { data: updated, error } = await supabase
    .from("tasks")
    .update({
      ...updates,
      completed_at: completedAt,
      recurrence_rule:
        updates.is_recurring === false
          ? null
          : updates.recurrence_rule !== undefined
          ? updates.recurrence_rule
          : prev.recurrence_rule,
    })
    .eq("id", taskId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  let spawnedNextTask: Task | null = null;
  if (
    prev.status !== "completed" &&
    nextStatus === "completed" &&
    prev.is_recurring &&
    prev.recurrence_rule
  ) {
    const nextDue = nextRecurrenceDate(prev.due_date, prev.recurrence_rule);
    spawnedNextTask = await createTask(supabase, userId, {
      title: prev.title,
      description: prev.description,
      priority: prev.priority,
      category: prev.category,
      due_date: nextDue,
      is_recurring: true,
      recurrence_rule: prev.recurrence_rule,
      estimated_minutes: prev.estimated_minutes,
      status: "todo",
    });
  }

  return { task: updated as Task, spawnedNextTask };
}

export async function deleteTask(
  supabase: SupabaseClient,
  userId: string,
  taskId: string
): Promise<void> {
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}
