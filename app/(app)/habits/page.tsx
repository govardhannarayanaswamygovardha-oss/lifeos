import { HabitsClient } from "@/components/habits/HabitsClient";
import { getOpenAIConfig } from "@/lib/supabase/env";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export default async function HabitsPage() {
  const { user, supabase, configured } = await getAuthenticatedUser();
  const openai = getOpenAIConfig();
  let timezone = "Asia/Kolkata";

  if (configured && supabase && user) {
    const { data } = await supabase
      .from("profiles")
      .select("timezone")
      .eq("id", user.id)
      .maybeSingle();
    if (data?.timezone) timezone = data.timezone;
  }

  return (
    <HabitsClient
      timezone={timezone}
      openaiConfigured={openai.isConfigured}
      supabaseConfigured={configured}
    />
  );
}
