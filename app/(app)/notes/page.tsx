import { NotesClient } from "@/components/notes/NotesClient";
import { getOpenAIConfig, getSupabaseConfig } from "@/lib/supabase/env";

export default function NotesPage() {
  const openai = getOpenAIConfig();
  const supabase = getSupabaseConfig();
  return (
    <NotesClient
      openaiConfigured={openai.isConfigured}
      supabaseConfigured={supabase.isConfigured}
    />
  );
}
