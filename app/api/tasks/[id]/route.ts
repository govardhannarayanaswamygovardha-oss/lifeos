import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { taskUpdateSchema } from "@/lib/validators/schemas";
import { deleteTask, updateTask } from "@/services/tasks.service";
import { safeErrorMessage } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid task ID", 400);
    const body = await request.json();
    const parsed = taskUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid task update", 400, parsed.error.flatten());
    }
    const result = await updateTask(auth.supabase, auth.user.id, id, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to update task"), 500);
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
    if (!isValidUuid(id)) return jsonError("Invalid task ID", 400);
    await deleteTask(auth.supabase, auth.user.id, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to delete task"), 500);
  }
}
