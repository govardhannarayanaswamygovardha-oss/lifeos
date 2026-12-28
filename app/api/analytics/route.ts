import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { getAnalyticsData } from "@/services/analytics.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const analytics = await getAnalyticsData(auth.supabase, auth.user.id);
    return NextResponse.json(analytics);
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load analytics"), 500);
  }
}
