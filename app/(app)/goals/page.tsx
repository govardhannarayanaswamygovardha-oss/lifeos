import { GoalsClient } from "@/components/goals/GoalsClient";
import { getOpenAIConfig, getSupabaseConfig } from "@/lib/supabase/env";

export default function GoalsPage() {
  const openai = getOpenAIConfig();
  const supabase = getSupabaseConfig();
  return (
    <GoalsClient
      openaiConfigured={openai.isConfigured}
      supabaseConfigured={supabase.isConfigured}
    />
  );
}
