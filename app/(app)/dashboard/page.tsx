import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getOpenAIConfig, getSupabaseConfig } from "@/lib/supabase/env";

export default function DashboardPage() {
  const supabase = getSupabaseConfig();
  const openai = getOpenAIConfig();

  return (
    <DashboardClient
      supabaseConfigured={supabase.isConfigured}
      openaiConfigured={openai.isConfigured}
    />
  );
}
