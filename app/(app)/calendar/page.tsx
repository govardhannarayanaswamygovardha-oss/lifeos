import { CalendarClient } from "@/components/calendar/CalendarClient";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export default async function CalendarPage() {
  const { user, supabase, configured } = await getAuthenticatedUser();
  let timezone = "Asia/Kolkata";

  if (configured && supabase && user) {
    const { data } = await supabase
      .from("profiles")
      .select("timezone")
      .eq("id", user.id)
      .maybeSingle();
    if (data?.timezone) timezone = data.timezone;
  }

  return <CalendarClient timezone={timezone} supabaseConfigured={configured} />;
}
