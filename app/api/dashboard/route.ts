import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { getDashboardSummary } from "@/services/dashboard.service";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const summary = await getDashboardSummary(auth.supabase, auth.user.id);
    return NextResponse.json(summary);
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load dashboard"), 500);
  }
}
