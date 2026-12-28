import { GoalsClient } from "@/components/goals/GoalsClient";
import { getOpenAIConfig } from "@/lib/supabase/env";

export default function GoalsPage() {
  const openai = getOpenAIConfig();
  return <GoalsClient openaiConfigured={openai.isConfigured} />;
}
