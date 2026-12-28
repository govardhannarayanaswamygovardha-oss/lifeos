export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  const isConfigured =
    Boolean(url) &&
    Boolean(anonKey) &&
    !url.includes("your-project-ref") &&
    !anonKey.includes("your-supabase-anon-key");

  return {
    url,
    anonKey,
    isConfigured,
  };
}

export function getOpenAIConfig() {
  const apiKey = process.env.OPENAI_API_KEY?.trim() || "";
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const isConfigured =
    Boolean(apiKey) && !apiKey.includes("your-openai-api-key");

  return {
    apiKey,
    model,
    isConfigured,
  };
}
