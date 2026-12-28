import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { getOpenAIConfig } from "@/lib/supabase/env";
import type { Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, supabase, configured } = await getAuthenticatedUser();
  const openai = getOpenAIConfig();

  if (configured && !user) {
    redirect("/login");
  }

  let profile: Profile | null = null;
  if (configured && supabase && user) {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!data) {
      const { data: created } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          email: user.email ?? null,
          full_name:
            (user.user_metadata?.full_name as string | undefined) ||
            user.email?.split("@")[0] ||
            "LifeOS User",
        })
        .select("*")
        .maybeSingle();
      profile = (created as Profile | null) ?? null;
    } else {
      profile = data as Profile;
    }
  }

  return (
    <AppShell
      profile={profile}
      userEmail={user?.email ?? null}
      supabaseConfigured={configured}
      openaiConfigured={openai.isConfigured}
    >
      {children}
    </AppShell>
  );
}
