import { NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-auth";
import { profileUpdateSchema } from "@/lib/validators/schemas";
import { safeErrorMessage } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("profiles")
    .select("*")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (error) return jsonError(error.message, 500);
  return NextResponse.json({ profile: data });
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid profile data", 400, parsed.error.flatten());
    }

    const { data, error } = await auth.supabase
      .from("profiles")
      .upsert({
        id: auth.user.id,
        email: auth.user.email ?? null,
        ...parsed.data,
      })
      .select("*")
      .single();

    if (error) return jsonError(error.message, 500);
    return NextResponse.json({ profile: data });
  } catch (err) {
    return jsonError(safeErrorMessage(err, "Failed to update profile"), 500);
  }
}
