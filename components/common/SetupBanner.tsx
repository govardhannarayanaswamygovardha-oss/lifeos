import { AlertTriangle, CheckCircle2, ExternalLink, Terminal } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SetupBannerProps {
  supabaseConfigured: boolean;
  openaiConfigured: boolean;
}

export function SetupBanner({
  supabaseConfigured,
  openaiConfigured,
}: SetupBannerProps) {
  if (supabaseConfigured && openaiConfigured) return null;

  return (
    <Card className="border-amber-500/40 bg-amber-500/5">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2 text-amber-400">
          <AlertTriangle className="h-5 w-5" />
          <CardTitle className="text-base">Environment Configuration Needed</CardTitle>
        </div>
        <CardDescription>
          Connect your credentials in <code className="rounded bg-muted px-1.5 py-0.5">.env.local</code> to enable full database persistence and AI capabilities.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-background/50 p-3">
          {supabaseConfigured ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <Terminal className="mt-0.5 h-4 w-4 text-amber-400 shrink-0" />
          )}
          <div>
            <p className="font-medium">
              Supabase Auth & PostgreSQL{" "}
              <span className="text-xs text-muted-foreground">
                ({supabaseConfigured ? "Connected" : "Not configured"})
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, then run SQL migrations in{" "}
              <code>supabase/migrations/</code>.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-background/50 p-3">
          {openaiConfigured ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <ExternalLink className="mt-0.5 h-4 w-4 text-amber-400 shrink-0" />
          )}
          <div>
            <p className="font-medium">
              OpenAI API{" "}
              <span className="text-xs text-muted-foreground">
                ({openaiConfigured ? "Connected" : "Not configured"})
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Set server-only <code>OPENAI_API_KEY</code> (and optional{" "}
              <code>OPENAI_MODEL</code>) to enable conversational planning & insights.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
