import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";
import { getSupabaseConfig } from "@/lib/supabase/env";

export default function AnalyticsPage() {
  const supabase = getSupabaseConfig();
  return <AnalyticsClient supabaseConfigured={supabase.isConfigured} />;
}
