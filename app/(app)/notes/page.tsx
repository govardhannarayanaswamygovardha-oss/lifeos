import { NotesClient } from "@/components/notes/NotesClient";
import { getOpenAIConfig } from "@/lib/supabase/env";

export default function NotesPage() {
  const openai = getOpenAIConfig();
  return <NotesClient openaiConfigured={openai.isConfigured} />;
}
