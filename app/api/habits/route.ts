import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { habitCreateSchema } from "@/lib/validators/schemas";
import { createHabit, listHabitsWithStats } from "@/services/habits.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { data: profile } = await auth.supabase
      .from("profiles")
      .select("timezone")
      .eq("id", auth.user.id)
      .maybeSingle();

    const habits = await listHabitsWithStats(
      auth.supabase,
      auth.user.id,
      profile?.timezone || "Asia/Kolkata"
    );
    return NextResponse.json({ habits });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load habits"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = habitCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid habit payload", 400, parsed.error.flatten());
    }
    const habit = await createHabit(auth.supabase, auth.user.id, parsed.data);
    return NextResponse.json({ habit }, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create habit"), 500);
  }
}
