import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { noteUpdateSchema } from "@/lib/validators/schemas";
import { deleteNote, updateNote } from "@/services/notes.service";
import { safeErrorMessage } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid note ID", 400);
    const body = await request.json();
    const parsed = noteUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid note update", 400, parsed.error.flatten());
    }
    const note = await updateNote(auth.supabase, auth.user.id, id, parsed.data);
    return NextResponse.json({ note });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to update note"), 500);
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
    if (!isValidUuid(id)) return jsonError("Invalid note ID", 400);
    await deleteNote(auth.supabase, auth.user.id, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to delete note"), 500);
  }
}
