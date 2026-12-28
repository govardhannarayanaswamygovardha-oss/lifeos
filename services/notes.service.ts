import type { SupabaseClient } from "@supabase/supabase-js";
import { sanitizeHtml } from "@/lib/sanitize";
import type { Note } from "@/types/database";

export async function listNotes(
  supabase: SupabaseClient,
  userId: string
): Promise<Note[]> {
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("user_id", userId)
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Note[];
}

export async function createNote(
  supabase: SupabaseClient,
  userId: string,
  payload: Partial<Note>
): Promise<Note> {
  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: userId,
      title: payload.title,
      content: payload.content ?? "",
      content_html: sanitizeHtml(payload.content_html ?? ""),
      category: payload.category ?? "General",
      tags: payload.tags ?? [],
      is_pinned: payload.is_pinned ?? false,
      is_archived: payload.is_archived ?? false,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Note;
}

export async function updateNote(
  supabase: SupabaseClient,
  userId: string,
  noteId: string,
  updates: Partial<Note>
): Promise<Note> {
  const safeUpdates =
    updates.content_html !== undefined
      ? { ...updates, content_html: sanitizeHtml(updates.content_html) }
      : updates;

  const { data, error } = await supabase
    .from("notes")
    .update(safeUpdates)
    .eq("id", noteId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as Note;
}

export async function deleteNote(
  supabase: SupabaseClient,
  userId: string,
  noteId: string
): Promise<void> {
  const { error } = await supabase
    .from("notes")
    .delete()
    .eq("id", noteId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}
