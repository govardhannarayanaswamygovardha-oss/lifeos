import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { taskCreateSchema } from "@/lib/validators/schemas";
import { createTask, listTasks } from "@/services/tasks.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const tasks = await listTasks(auth.supabase, auth.user.id);
    return NextResponse.json({ tasks });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load tasks"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = taskCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid task payload", 400, parsed.error.flatten());
    }
    const task = await createTask(auth.supabase, auth.user.id, parsed.data);
    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create task"), 500);
  }
}
