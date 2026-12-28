import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { habitLogToggleSchema } from "@/lib/validators/schemas";
import { toggleHabitLog } from "@/services/habits.service";
import { safeErrorMessage } from "@/lib/utils";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id: habitId } = await context.params;
    if (!isValidUuid(habitId)) return jsonError("Invalid habit ID", 400);
    const body = await request.json();
    const parsed = habitLogToggleSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid habit log payload", 400, parsed.error.flatten());
    }

    const log = await toggleHabitLog(
      auth.supabase,
      auth.user.id,
      habitId,
      parsed.data.log_date,
      parsed.data.completed,
      parsed.data.notes
    );
    return NextResponse.json({ log });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to toggle habit log"), 500);
  }
}
