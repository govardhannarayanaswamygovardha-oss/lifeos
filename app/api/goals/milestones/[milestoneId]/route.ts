import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { milestoneUpdateSchema } from "@/lib/validators/schemas";
import { recomputeGoalProgress } from "@/services/goals.service";
import { safeErrorMessage } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ milestoneId: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { milestoneId } = await context.params;
    if (!isValidUuid(milestoneId)) return jsonError("Invalid milestone ID", 400);
    const body = await request.json();
    const parsed = milestoneUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid milestone update", 400, parsed.error.flatten());
    }

    const updatePayload: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.is_completed !== undefined) {
      updatePayload.completed_at = parsed.data.is_completed
        ? new Date().toISOString()
        : null;
    }

    const { data: milestone, error } = await auth.supabase
      .from("goal_milestones")
      .update(updatePayload)
      .eq("id", milestoneId)
      .eq("user_id", auth.user.id)
      .select("*")
      .single();

    if (error || !milestone) return jsonError("Milestone not found", 404);

    const goal = await recomputeGoalProgress(
      auth.supabase,
      auth.user.id,
      milestone.goal_id
    );
    return NextResponse.json({ milestone, goal });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to update milestone"), 500);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ milestoneId: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { milestoneId } = await context.params;
    if (!isValidUuid(milestoneId)) return jsonError("Invalid milestone ID", 400);
    const { data: existing } = await auth.supabase
      .from("goal_milestones")
      .select("goal_id")
      .eq("id", milestoneId)
      .eq("user_id", auth.user.id)
      .single();

    if (!existing) return jsonError("Milestone not found", 404);

    const { error } = await auth.supabase
      .from("goal_milestones")
      .delete()
      .eq("id", milestoneId)
      .eq("user_id", auth.user.id);

    if (error) return jsonError(error.message, 500);

    const goal = await recomputeGoalProgress(
      auth.supabase,
      auth.user.id,
      existing.goal_id
    );
    return NextResponse.json({ deleted: true, goal });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to delete milestone"), 500);
  }
}
