import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { goalCreateSchema } from "@/lib/validators/schemas";
import { createGoal, listGoalsWithMilestones } from "@/services/goals.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const goals = await listGoalsWithMilestones(auth.supabase, auth.user.id);
    return NextResponse.json({ goals });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load goals"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = goalCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid goal payload", 400, parsed.error.flatten());
    }
    const goal = await createGoal(auth.supabase, auth.user.id, parsed.data);
    return NextResponse.json({ goal }, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create goal"), 500);
  }
}
