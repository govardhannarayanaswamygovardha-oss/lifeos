import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { noteCreateSchema } from "@/lib/validators/schemas";
import { createNote, listNotes } from "@/services/notes.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const notes = await listNotes(auth.supabase, auth.user.id);
    return NextResponse.json({ notes });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load notes"), 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = noteCreateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid note payload", 400, parsed.error.flatten());
    }
    const note = await createNote(auth.supabase, auth.user.id, parsed.data);
    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to create note"), 500);
  }
}
