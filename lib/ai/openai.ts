import OpenAI from "openai";
import { getOpenAIConfig } from "@/lib/supabase/env";

let cachedClient: OpenAI | null = null;
let cachedKey: string | null = null;

export function getOpenAIClient(): { client: OpenAI; model: string } {
  const { apiKey, model, isConfigured } = getOpenAIConfig();
  if (!isConfigured) {
    throw new Error("OPENAI_NOT_CONFIGURED");
  }

  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new OpenAI({ apiKey });
    cachedKey = apiKey;
  }

  return { client: cachedClient, model };
}
