import { redirect } from "next/navigation";
import { LandingPage } from "@/components/marketing/LandingPage";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { user, configured } = await getAuthenticatedUser();
  if (user) {
    redirect("/dashboard");
  }

  return <LandingPage supabaseConfigured={configured} />;
}
