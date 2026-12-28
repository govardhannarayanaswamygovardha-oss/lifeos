import { NextResponse } from "next/server";
import { getOpenAIConfig, getSupabaseConfig } from "@/lib/supabase/env";

export async function GET() {
  const supabase = getSupabaseConfig();
  const openai = getOpenAIConfig();
  return NextResponse.json({
    status: "ok",
    app: "LifeOS",
    integrations: {
      supabase: supabase.isConfigured,
      openai: openai.isConfigured,
    },
    timestamp: new Date().toISOString(),
  });
}
