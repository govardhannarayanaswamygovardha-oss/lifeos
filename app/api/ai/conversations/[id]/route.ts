import { NextResponse } from "next/server";
import { isValidUuid, jsonError, requireApiAuth } from "@/lib/api-auth";
import { safeErrorMessage } from "@/lib/utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid conversation ID", 400);
    const { data: conv } = await auth.supabase
      .from("conversations")
      .select("*")
      .eq("id", id)
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (!conv) return jsonError("Conversation not found", 404);

    const { data: messages, error } = await auth.supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", id)
      .eq("user_id", auth.user.id)
      .order("created_at", { ascending: true });

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({ conversation: conv, messages: messages ?? [] });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load conversation"), 500);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid conversation ID", 400);
    const { error } = await auth.supabase
      .from("conversations")
      .delete()
      .eq("id", id)
      .eq("user_id", auth.user.id);

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to delete conversation"), 500);
  }
}
