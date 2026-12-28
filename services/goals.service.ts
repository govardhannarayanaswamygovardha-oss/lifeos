import type { SupabaseClient } from "@supabase/supabase-js";
import type { Goal, GoalMilestone } from "@/types/database";

export async function listGoalsWithMilestones(
  supabase: SupabaseClient,
  userId: string
): Promise<Goal[]> {
  const [{ data: goals, error: goalsErr }, { data: milestones, error: msErr }] =
    await Promise.all([
      supabase
        .from("goals")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("goal_milestones")
        .select("*")
        .eq("user_id", userId)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

  if (goalsErr) throw new Error(goalsErr.message);
  if (msErr) throw new Error(msErr.message);

  const byGoal = new Map<string, GoalMilestone[]>();
  for (const m of (milestones ?? []) as GoalMilestone[]) {
    const list = byGoal.get(m.goal_id) ?? [];
    list.push(m);
    byGoal.set(m.goal_id, list);
  }

  return ((goals ?? []) as Goal[]).map((g) => ({
    ...g,
    milestones: byGoal.get(g.id) ?? [],
  }));
}

export async function recomputeGoalProgress(
  supabase: SupabaseClient,
  userId: string,
  goalId: string
): Promise<Goal> {
  const { data: milestones } = await supabase
    .from("goal_milestones")
    .select("is_completed")
    .eq("goal_id", goalId)
    .eq("user_id", userId);

  if (milestones && milestones.length > 0) {
    const completed = milestones.filter((m) => m.is_completed).length;
    const progress = Math.round((completed / milestones.length) * 100);
    const status = progress === 100 ? "completed" : "active";

    const { data, error } = await supabase
      .from("goals")
      .update({ progress, status })
      .eq("id", goalId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as Goal;
  }

  const { data, error } = await supabase
    .from("goals")
    .select("*")
    .eq("id", goalId)
    .eq("user_id", userId)
    .single();
  if (error) throw new Error(error.message);
  return data as Goal;
}

export async function createGoal(
  supabase: SupabaseClient,
  userId: string,
  payload: Omit<Partial<Goal>, "milestones"> & {
    milestones?: Array<{ title: string; due_date?: string | null }>;
  }
): Promise<Goal> {
  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: userId,
      title: payload.title,
      description: payload.description ?? "",
      category: payload.category ?? "Personal",
      target_date: payload.target_date ?? null,
      status: payload.status ?? "active",
      progress: payload.progress ?? 0,
      color: payload.color ?? "#8b5cf6",
      is_ai_suggested: payload.is_ai_suggested ?? false,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  const goal = data as Goal;

  let createdMilestones: GoalMilestone[] = [];
  if (payload.milestones && payload.milestones.length > 0) {
    const { data: msData, error: msErr } = await supabase
      .from("goal_milestones")
      .insert(
        payload.milestones.map((m, index) => ({
          goal_id: goal.id,
          user_id: userId,
          title: m.title,
          due_date: m.due_date ?? null,
          position: index,
        }))
      )
      .select("*");
    if (msErr) throw new Error(msErr.message);
    createdMilestones = (msData ?? []) as GoalMilestone[];
  }

  return { ...goal, milestones: createdMilestones };
}

export async function updateGoal(
  supabase: SupabaseClient,
  userId: string,
  goalId: string,
  updates: Partial<Goal>
): Promise<Goal> {
  const payload = { ...updates };
  if (payload.progress === 100 && !payload.status) {
    payload.status = "completed";
  }
  const { data, error } = await supabase
    .from("goals")
    .update(payload)
    .eq("id", goalId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Goal;
}

export async function deleteGoal(
  supabase: SupabaseClient,
  userId: string,
  goalId: string
): Promise<void> {
  const { error } = await supabase
    .from("goals")
    .delete()
    .eq("id", goalId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}
