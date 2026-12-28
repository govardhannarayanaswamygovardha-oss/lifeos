import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { reminderUpdateSchema } from "@/lib/validators/schemas";
import { safeErrorMessage } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid reminder ID", 400);
    const body = await request.json();
    const parsed = reminderUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid reminder update", 400, parsed.error.flatten());
    }

    const { data, error } = await auth.supabase
      .from("reminders")
      .update(parsed.data)
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .select("*")
      .single();

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({ reminder: data });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to update reminder"), 500);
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
    if (!isValidUuid(id)) return jsonError("Invalid reminder ID", 400);
    const { error } = await auth.supabase
      .from("reminders")
      .delete()
      .eq("id", id)
      .eq("user_id", auth.user.id);

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to delete reminder"), 500);
  }
}
