import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { data, error } = await auth.supabase
      .from("conversations")
      .select("*")
      .eq("user_id", auth.user.id)
      .order("last_message_at", { ascending: false });

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({ conversations: data ?? [] });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load conversations"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const title =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim().slice(0, 120)
        : "New Conversation";

    const { data, error } = await auth.supabase
      .from("conversations")
      .insert({
        user_id: auth.user.id,
        title,
        last_message_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({ conversation: data }, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create conversation"), 500);
  }
}
