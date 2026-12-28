import { FinanceClient } from "@/components/finance/FinanceClient";
import { getOpenAIConfig } from "@/lib/supabase/env";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export default async function FinancePage() {
  const { user, supabase, configured } = await getAuthenticatedUser();
  const openai = getOpenAIConfig();
  let currency = "INR";
  let timezone = "Asia/Kolkata";

  if (configured && supabase && user) {
    const { data } = await supabase
      .from("profiles")
      .select("currency, timezone")
      .eq("id", user.id)
      .maybeSingle();
    if (data?.currency) currency = data.currency;
    if (data?.timezone) timezone = data.timezone;
  }

  return (
    <FinanceClient
      currency={currency}
      timezone={timezone}
      openaiConfigured={openai.isConfigured}
      supabaseConfigured={configured}
    />
  );
}
