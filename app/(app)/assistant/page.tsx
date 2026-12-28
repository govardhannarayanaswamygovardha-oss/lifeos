import { AssistantClient } from "@/components/assistant/AssistantClient";
import { getOpenAIConfig, getSupabaseConfig } from "@/lib/supabase/env";

export default function AssistantPage() {
  const openai = getOpenAIConfig();
  const supabase = getSupabaseConfig();
  return (
    <AssistantClient
      openaiConfigured={openai.isConfigured}
      supabaseConfigured={supabase.isConfigured}
    />
  );
}
