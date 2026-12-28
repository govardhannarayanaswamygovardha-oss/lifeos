import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import {
  aiConfirmActionSchema,
  eventCreateSchema,
  goalCreateSchema,
  habitCreateSchema,
  taskCreateSchema,
} from "@/lib/validators/schemas";
import { createEvent, deleteEvent } from "@/services/calendar.service";
import { createGoal } from "@/services/goals.service";
import { createHabit } from "@/services/habits.service";
import { createTask, deleteTask } from "@/services/tasks.service";
import { safeErrorMessage } from "@/lib/utils";
import type { PendingAIAction } from "@/types/database";

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = aiConfirmActionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid confirmation payload", 400, parsed.error.flatten());
    }

    const { messageId, decision } = parsed.data;

    const { data: msg, error: fetchErr } = await auth.supabase
      .from("messages")
      .select("*")
      .eq("id", messageId)
      .eq("user_id", auth.user.id)
      .single();

    if (fetchErr || !msg) return jsonError("Action message not found", 404);
    if (!msg.pending_action || msg.action_status !== "pending") {
      return jsonError("This action has already been processed", 400);
    }

    if (decision === "cancel") {
      const { data: updated } = await auth.supabase
        .from("messages")
        .update({ action_status: "cancelled" })
        .eq("id", messageId)
        .eq("user_id", auth.user.id)
        .select("*")
        .single();
      return NextResponse.json({ status: "cancelled", message: updated });
    }

    const pending = msg.pending_action as PendingAIAction;
    let executedCount = 0;

    for (const item of pending.items) {
      if (item.type === "task") {
        const v = taskCreateSchema.safeParse(item.payload);
        if (v.success) {
          await createTask(auth.supabase, auth.user.id, v.data);
          executedCount += 1;
        }
      } else if (item.type === "event") {
        const v = eventCreateSchema.safeParse(item.payload);
        if (v.success) {
          await createEvent(auth.supabase, auth.user.id, v.data);
          executedCount += 1;
        }
      } else if (item.type === "goal") {
        const v = goalCreateSchema.safeParse(item.payload);
        if (v.success) {
          await createGoal(auth.supabase, auth.user.id, {
            ...v.data,
            is_ai_suggested: true,
          });
          executedCount += 1;
        }
      } else if (item.type === "habit") {
        const v = habitCreateSchema.safeParse(item.payload);
        if (v.success) {
          await createHabit(auth.supabase, auth.user.id, v.data);
          executedCount += 1;
        }
      } else if (item.type === "delete_task") {
        const taskId = String(item.payload.task_id || "");
        if (taskId) {
          await deleteTask(auth.supabase, auth.user.id, taskId);
          executedCount += 1;
        }
      } else if (item.type === "delete_event") {
        const eventId = String(item.payload.event_id || "");
        if (eventId) {
          await deleteEvent(auth.supabase, auth.user.id, eventId);
          executedCount += 1;
        }
      }
    }

    const { data: updated } = await auth.supabase
      .from("messages")
      .update({ action_status: "executed" })
      .eq("id", messageId)
      .eq("user_id", auth.user.id)
      .select("*")
      .single();

    return NextResponse.json({
      status: "executed",
      executedCount,
      message: updated,
    });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to confirm AI action"), 500);
  }
}
