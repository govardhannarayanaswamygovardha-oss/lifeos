import { NextResponse } from "next/server";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { aiChatRequestSchema, taskCreateSchema } from "@/lib/validators/schemas";
import { getOpenAIClient } from "@/lib/ai/openai";
import { buildUserLifeOSContext } from "@/lib/ai/context";
import {
  AI_TOOL_DEFINITIONS,
  proposeDeleteEventSchema,
  proposeDeleteTaskSchema,
  proposeGoalArgsSchema,
  proposeHabitArgsSchema,
  proposeScheduleArgsSchema,
} from "@/lib/ai/tools";
import { createTask } from "@/services/tasks.service";
import { safeErrorMessage } from "@/lib/utils";
import type { PendingAIAction } from "@/types/database";

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const rate = checkRateLimit(`ai-chat:${auth.user.id}`, 20, 60_000);
  if (!rate.allowed) {
    return jsonError(
      `Rate limit exceeded. Please wait ${rate.resetInSeconds}s before sending another message.`,
      429
    );
  }

  let openaiClient;
  let model;
  try {
    const cfg = getOpenAIClient();
    openaiClient = cfg.client;
    model = cfg.model;
  } catch {
    return NextResponse.json(
      {
        error:
          "OpenAI API is not configured. Add OPENAI_API_KEY to your server environment variables.",
        code: "OPENAI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = aiChatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid message payload", 400, parsed.error.flatten());
    }

    const { message } = parsed.data;
    let conversationId = parsed.data.conversationId ?? null;

    if (conversationId) {
      const { data: conv } = await auth.supabase
        .from("conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", auth.user.id)
        .maybeSingle();
      if (!conv) return jsonError("Conversation not found", 404);
    } else {
      const title =
        message.length > 48 ? `${message.slice(0, 48).trim()}…` : message;
      const { data: createdConv, error: convErr } = await auth.supabase
        .from("conversations")
        .insert({
          user_id: auth.user.id,
          title,
          last_message_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (convErr || !createdConv) {
        return jsonError("Failed to start conversation", 500);
      }
      conversationId = createdConv.id;
    }

    // Save user message
    const { data: userMsg, error: userMsgErr } = await auth.supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        user_id: auth.user.id,
        role: "user",
        content: message,
      })
      .select("*")
      .single();

    if (userMsgErr) return jsonError(userMsgErr.message, 500);

    // Fetch recent history + live LifeOS context
    const [{ data: history }, lifeContext] = await Promise.all([
      auth.supabase
        .from("messages")
        .select("role, content")
        .eq("conversation_id", conversationId)
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: true })
        .limit(14),
      buildUserLifeOSContext(auth.supabase, auth.user.id),
    ]);

    const systemPrompt = `You are LifeOS AI, an intelligent, proactive personal life operating system assistant.
You are helping ${lifeContext.userName}.
User Timezone: ${lifeContext.timezone}
User Currency: ${lifeContext.currency}
Today's Date in User Timezone: ${lifeContext.todayDate}
Current UTC ISO Time: ${lifeContext.currentIsoNow}

STRICT RULES:
1. You ONLY know the user's authorized LifeOS data provided below. Never fabricate tasks, balances, or events not present in context.
2. NEVER execute financial transactions or claim you moved money. For finance requests, analyze spending and give actionable budget improvements.
3. For daily/weekly schedule planning (e.g. "Plan my day..."), ALWAYS call \`propose_daily_schedule\` with concrete ISO-8601 timestamps in the user's timezone (${lifeContext.timezone}) so the user can review and confirm saving them.
4. For destructive actions (deleting tasks/events), ALWAYS call \`propose_delete_task\` or \`propose_delete_event\` to request explicit confirmation.
5. For single task creation (e.g. "Add a task to..."), call \`create_task\`.
6. Use crisp Markdown formatting in responses.

AUTHORIZED USER DATA SNAPSHOT:
${JSON.stringify(lifeContext)}`;

    const chatMessages: ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...(history ?? [])
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
    ];

    const completion = await openaiClient.chat.completions.create({
      model,
      messages: chatMessages,
      tools: AI_TOOL_DEFINITIONS,
      tool_choice: "auto",
      temperature: 0.4,
    });

    const choice = completion.choices[0]?.message;
    let assistantText = choice?.content || "";
    let pendingAction: PendingAIAction | null = null;
    const executedToolNotes: string[] = [];

    if (choice?.tool_calls && choice.tool_calls.length > 0) {
      const toolResultsForFollowup: ChatCompletionMessageParam[] = [
        choice as ChatCompletionMessageParam,
      ];

      for (const tc of choice.tool_calls) {
        const fnName = tc.function.name;
        let rawArgs: Record<string, unknown> = {};
        try {
          rawArgs = JSON.parse(tc.function.arguments || "{}");
        } catch {
          rawArgs = {};
        }

        if (fnName === "create_task") {
          const valid = taskCreateSchema.safeParse(rawArgs);
          if (valid.success) {
            const created = await createTask(
              auth.supabase,
              auth.user.id,
              valid.data
            );
            executedToolNotes.push(`Created task "${created.title}"`);
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: true, task: created }),
            });
          } else {
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: false, error: valid.error.message }),
            });
          }
        } else if (fnName === "propose_daily_schedule") {
          const valid = proposeScheduleArgsSchema.safeParse(rawArgs);
          if (valid.success) {
            pendingAction = {
              id: crypto.randomUUID(),
              toolName: "propose_daily_schedule",
              summary: valid.data.summary,
              destructive: false,
              items: [
                ...valid.data.events.map((ev) => ({
                  type: "event" as const,
                  title: ev.title,
                  details: `${ev.start_time} → ${ev.end_time}`,
                  payload: ev as unknown as Record<string, unknown>,
                })),
                ...valid.data.tasks.map((t) => ({
                  type: "task" as const,
                  title: t.title,
                  details: `${t.priority} priority • ${t.category}`,
                  payload: t as unknown as Record<string, unknown>,
                })),
              ],
            };
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({
                ok: true,
                status: "awaiting_user_confirmation",
                itemCount: pendingAction.items.length,
              }),
            });
          } else {
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: false, error: valid.error.message }),
            });
          }
        } else if (fnName === "propose_goal") {
          const valid = proposeGoalArgsSchema.safeParse(rawArgs);
          if (valid.success) {
            pendingAction = {
              id: crypto.randomUUID(),
              toolName: "propose_goal",
              summary: `Create goal: ${valid.data.title}`,
              destructive: false,
              items: [
                {
                  type: "goal",
                  title: valid.data.title,
                  details: valid.data.category,
                  payload: valid.data as unknown as Record<string, unknown>,
                },
              ],
            };
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: true, status: "awaiting_user_confirmation" }),
            });
          } else {
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: false, error: valid.error.message }),
            });
          }
        } else if (fnName === "propose_habit") {
          const valid = proposeHabitArgsSchema.safeParse(rawArgs);
          if (valid.success) {
            pendingAction = {
              id: crypto.randomUUID(),
              toolName: "propose_habit",
              summary: `Create habit: ${valid.data.title}`,
              destructive: false,
              items: [
                {
                  type: "habit",
                  title: valid.data.title,
                  details: `${valid.data.frequency} • ${valid.data.category}`,
                  payload: valid.data as unknown as Record<string, unknown>,
                },
              ],
            };
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: true, status: "awaiting_user_confirmation" }),
            });
          } else {
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: false, error: valid.error.message }),
            });
          }
        } else if (fnName === "propose_delete_task") {
          const valid = proposeDeleteTaskSchema.safeParse(rawArgs);
          if (valid.success) {
            pendingAction = {
              id: crypto.randomUUID(),
              toolName: "propose_delete_task",
              summary: `Delete task: ${valid.data.title}`,
              destructive: true,
              items: [
                {
                  type: "delete_task",
                  title: valid.data.title,
                  details: valid.data.reason || "Requires explicit confirmation",
                  payload: valid.data as unknown as Record<string, unknown>,
                },
              ],
            };
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: true, status: "awaiting_user_confirmation" }),
            });
          } else {
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: false, error: valid.error.message }),
            });
          }
        } else if (fnName === "propose_delete_event") {
          const valid = proposeDeleteEventSchema.safeParse(rawArgs);
          if (valid.success) {
            pendingAction = {
              id: crypto.randomUUID(),
              toolName: "propose_delete_event",
              summary: `Delete event: ${valid.data.title}`,
              destructive: true,
              items: [
                {
                  type: "delete_event",
                  title: valid.data.title,
                  details: valid.data.reason || "Requires explicit confirmation",
                  payload: valid.data as unknown as Record<string, unknown>,
                },
              ],
            };
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: true, status: "awaiting_user_confirmation" }),
            });
          } else {
            toolResultsForFollowup.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ ok: false, error: valid.error.message }),
            });
          }
        } else {
          toolResultsForFollowup.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify({ ok: false, error: `Unknown tool: ${fnName}` }),
          });
        }
      }

      if (!assistantText.trim()) {
        const followup = await openaiClient.chat.completions.create({
          model,
          messages: [...chatMessages, ...toolResultsForFollowup],
          temperature: 0.4,
        });
        assistantText =
          followup.choices[0]?.message?.content ||
          (pendingAction
            ? `I prepared **${pendingAction.summary}**. Please confirm below if you'd like me to save it to LifeOS.`
            : executedToolNotes.join(". ") || "Done!");
      }
    }

    const { data: assistantMsg, error: assistantErr } = await auth.supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        user_id: auth.user.id,
        role: "assistant",
        content: assistantText,
        tool_calls: choice?.tool_calls ?? null,
        pending_action: pendingAction,
        action_status: pendingAction ? "pending" : null,
      })
      .select("*")
      .single();

    if (assistantErr) return jsonError(assistantErr.message, 500);

    await auth.supabase
      .from("conversations")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", conversationId)
      .eq("user_id", auth.user.id);

    return NextResponse.json({
      conversationId,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "AI assistant failed to respond"), 500);
  }
}
