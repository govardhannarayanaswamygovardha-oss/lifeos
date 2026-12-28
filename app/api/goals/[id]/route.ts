import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { goalUpdateSchema } from "@/lib/validators/schemas";
import { deleteGoal, updateGoal } from "@/services/goals.service";
import { safeErrorMessage } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid goal ID", 400);
    const body = await request.json();
    const parsed = goalUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid goal update", 400, parsed.error.flatten());
    }
    const goal = await updateGoal(auth.supabase, auth.user.id, id, parsed.data);
    return NextResponse.json({ goal });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to update goal"), 500);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid goal ID", 400);
    await deleteGoal(auth.supabase, auth.user.id, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to delete goal"), 500);
  }
}
