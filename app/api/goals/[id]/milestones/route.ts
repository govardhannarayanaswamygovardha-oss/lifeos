import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { milestoneCreateSchema } from "@/lib/validators/schemas";
import { recomputeGoalProgress } from "@/services/goals.service";
import { safeErrorMessage } from "@/lib/utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id: goalId } = await context.params;
    if (!isValidUuid(goalId)) return jsonError("Invalid goal ID", 400);
    const body = await request.json();
    const parsed = milestoneCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid milestone data", 400, parsed.error.flatten());
    }

    const { data: goal } = await auth.supabase
      .from("goals")
      .select("id")
      .eq("id", goalId)
      .eq("user_id", auth.user.id)
      .single();

    if (!goal) return jsonError("Goal not found", 404);

    const { data: milestone, error } = await auth.supabase
      .from("goal_milestones")
      .insert({
        goal_id: goalId,
        user_id: auth.user.id,
        title: parsed.data.title,
        due_date: parsed.data.due_date ?? null,
        is_completed: parsed.data.is_completed,
        completed_at: parsed.data.is_completed ? new Date().toISOString() : null,
      })
      .select("*")
      .single();

    if (error) return jsonError(error.message, 500);

    const updatedGoal = await recomputeGoalProgress(
      auth.supabase,
      auth.user.id,
      goalId
    );
    return NextResponse.json({ milestone, goal: updatedGoal }, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to add milestone"), 500);
  }
}
