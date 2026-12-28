import { SettingsClient } from "@/components/settings/SettingsClient";
import { getOpenAIConfig, getSupabaseConfig } from "@/lib/supabase/env";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export default async function SettingsPage() {
  const { user, supabase } = await getAuthenticatedUser();
  const supabaseCfg = getSupabaseConfig();
  const openaiCfg = getOpenAIConfig();

  let profile: Profile | null = null;
  if (supabaseCfg.isConfigured && supabase && user) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    profile = (data as Profile | null) ?? null;
  }

  return (
    <SettingsClient
      initialProfile={profile}
      userEmail={user?.email ?? null}
      userId={user?.id ?? null}
      supabaseConfigured={supabaseCfg.isConfigured}
      openaiConfigured={openaiCfg.isConfigured}
    />
  );
}
