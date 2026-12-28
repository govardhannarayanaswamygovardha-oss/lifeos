import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { aiInsightRequestSchema } from "@/lib/validators/schemas";
import { getOpenAIClient } from "@/lib/ai/openai";
import { buildUserLifeOSContext } from "@/lib/ai/context";
import { safeErrorMessage } from "@/lib/utils";

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const rate = checkRateLimit(`ai-insights:${auth.user.id}`, 15, 60_000);
  if (!rate.allowed) {
    return jsonError(
      `Rate limit exceeded. Try again in ${rate.resetInSeconds}s.`,
      429
    );
  }

  let client;
  let model;
  try {
    const cfg = getOpenAIClient();
    client = cfg.client;
    model = cfg.model;
  } catch {
    return NextResponse.json(
      {
        error:
          "OpenAI API is not configured. Add OPENAI_API_KEY in .env.local to generate AI insights.",
        code: "OPENAI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = aiInsightRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid insight request", 400, parsed.error.flatten());
    }

    const { type, noteId } = parsed.data;

    if (type === "note_summary") {
      if (!noteId) return jsonError("noteId is required for note_summary", 400);
      const { data: note, error: noteErr } = await auth.supabase
        .from("notes")
        .select("*")
        .eq("id", noteId)
        .eq("user_id", auth.user.id)
        .single();

      if (noteErr || !note) return jsonError("Note not found", 404);

      const completion = await client.chat.completions.create({
        model,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "Summarize the user's note concisely in 3-5 bullet points with key takeaways and action items.",
          },
          {
            role: "user",
            content: `Title: ${note.title}\n\nContent:\n${note.content}`,
          },
        ],
      });

      const summary =
        completion.choices[0]?.message?.content?.trim() || "No summary generated.";

      await auth.supabase
        .from("notes")
        .update({ summary })
        .eq("id", noteId)
        .eq("user_id", auth.user.id);

      return NextResponse.json({ summary });
    }

    const context = await buildUserLifeOSContext(auth.supabase, auth.user.id);

    const promptByType: Record<string, string> = {
      daily: `Give 3 crisp, personalized daily productivity insights based strictly on the user's real tasks, upcoming events, habits, and monthly spending. Include specific priorities for today.`,
      goals: `Recommend 3 practical personal goals or milestone adjustments tailored to the user's existing goals, tasks, and habits. Format as concise Markdown bullet points.`,
      habits: `Analyze the user's current habit streaks and completion rates and recommend 3 realistic habit improvements or new micro-habits.`,
      finance: `Analyze the user's monthly income, expenses, and category budgets in ${context.currency}. Highlight top spending categories, budget risks, and 3 concrete savings improvements. Do NOT execute any transactions.`,
    };

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.4,
      messages: [
        {
          role: "system",
          content:
            "You are LifeOS AI analyst. Be specific, concise, encouraging, and grounded strictly in the user's real LifeOS data.",
        },
        {
          role: "user",
          content: `${promptByType[type]}\n\nUSER DATA:\n${JSON.stringify(context)}`,
        },
      ],
    });

    const insight =
      completion.choices[0]?.message?.content?.trim() || "No insights available yet.";
    return NextResponse.json({ insight });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to generate AI insight"), 500);
  }
}
