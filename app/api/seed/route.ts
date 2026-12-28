import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { clearAllUserData, seedDemoDataForUser } from "@/services/seed.service";
import { safeErrorMessage } from "@/lib/utils";

export async function POST() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const { data: profile } = await auth.supabase
      .from("profiles")
      .select("timezone, currency")
      .eq("id", auth.user.id)
      .maybeSingle();

    const result = await seedDemoDataForUser(
      auth.supabase,
      auth.user.id,
      profile?.timezone || "Asia/Kolkata",
      profile?.currency || "INR"
    );

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to load demo data"), 500);
  }
}

export async function DELETE() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    await clearAllUserData(auth.supabase, auth.user.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to clear data"), 500);
  }
}
