import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { reminderCreateSchema } from "@/lib/validators/schemas";
import { createReminder, listReminders } from "@/services/reminders.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const reminders = await listReminders(auth.supabase, auth.user.id);
    return NextResponse.json({ reminders });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load reminders"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = reminderCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid reminder payload", 400, parsed.error.flatten());
    }
    const reminder = await createReminder(auth.supabase, auth.user.id, parsed.data);
    return NextResponse.json({ reminder }, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create reminder"), 500);
  }
}
