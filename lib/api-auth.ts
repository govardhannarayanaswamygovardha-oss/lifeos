import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid();

export function isValidUuid(id: string): boolean {
  return uuidSchema.safeParse(id).success;
}

export type AuthRouteResult =
  | {
      ok: true;
      user: User;
      supabase: SupabaseClient;
    }
  | {
      ok: false;
      response: NextResponse;
    };

export async function requireApiAuth(): Promise<AuthRouteResult> {
  const { user, supabase, configured } = await getAuthenticatedUser();
  if (!configured || !supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
          code: "SUPABASE_NOT_CONFIGURED",
        },
        { status: 503 }
      ),
    };
  }
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, user, supabase };
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  );
}
