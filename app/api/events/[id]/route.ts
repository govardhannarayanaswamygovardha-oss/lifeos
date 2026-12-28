import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { eventUpdateSchema } from "@/lib/validators/schemas";
import { deleteEvent, updateEvent } from "@/services/calendar.service";
import { safeErrorMessage } from "@/lib/utils";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid event ID", 400);
    const body = await request.json();
    const parsed = eventUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid event update", 400, parsed.error.flatten());
    }
    if (
      parsed.data.start_time &&
      parsed.data.end_time &&
      new Date(parsed.data.end_time).getTime() <
        new Date(parsed.data.start_time).getTime()
    ) {
      return jsonError("End time must be after or equal to start time", 400);
    }
    const event = await updateEvent(auth.supabase, auth.user.id, id, parsed.data);
    return NextResponse.json({ event });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to update event"), 500);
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
    if (!isValidUuid(id)) return jsonError("Invalid event ID", 400);
    await deleteEvent(auth.supabase, auth.user.id, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to delete event"), 500);
  }
}
