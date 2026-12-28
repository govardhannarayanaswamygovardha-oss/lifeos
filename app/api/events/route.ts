import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { eventCreateSchema } from "@/lib/validators/schemas";
import { createEvent, listEvents } from "@/services/calendar.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from") || undefined;
    const to = searchParams.get("to") || undefined;
    const events = await listEvents(auth.supabase, auth.user.id, { from, to });
    return NextResponse.json({ events });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load events"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = eventCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid event payload", 400, parsed.error.flatten());
    }
    const event = await createEvent(auth.supabase, auth.user.id, parsed.data);
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create event"), 500);
  }
}
