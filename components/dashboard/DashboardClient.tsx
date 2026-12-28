"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Activity,
  ArrowRight,
  Bot,
  CalendarDays,
  CheckCircle2,
  Clock,
  Database,
  Flame,
  Gauge,
  ListChecks,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { DashboardSkeleton } from "@/components/common/LoadingSkeletons";
import { formatCurrency } from "@/lib/currency";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/date";
import { getGreeting } from "@/lib/utils";
import type { DashboardSummary, Task } from "@/types/database";

export function DashboardClient({
  supabaseConfigured,
  openaiConfigured,
}: {
  supabaseConfigured: boolean;
  openaiConfigured: boolean;
}) {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(new Date());
  const [insight, setInsight] = useState<string | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboard = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard");
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to load dashboard");
      }
      const json: DashboardSummary = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const generateInsight = async () => {
    if (!openaiConfigured) {
      toast.error("Configure OPENAI_API_KEY in .env.local to generate AI insights.");
      return;
    }
    setInsightLoading(true);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "daily" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to generate insights");
      setInsight(json.insight);
      toast.success("Daily AI insights refreshed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI insight failed");
    } finally {
      setInsightLoading(false);
    }
  };

  const toggleTask = async (task: Task) => {
    const nextStatus = task.status === "completed" ? "todo" : "completed";
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update task");
      toast.success(
        nextStatus === "completed" ? "Task completed!" : "Task reopened"
      );
      fetchDashboard();
    } catch {
      toast.error("Could not update task");
    }
  };

  const handleLoadDemoData = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      if (!res.ok) throw new Error("Failed to seed demo data");
      toast.success("Sample LifeOS workspace loaded!");
      fetchDashboard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Seed failed");
    } finally {
      setSeeding(false);
    }
  };

  if (loading) return <DashboardSkeleton />;

  if (!supabaseConfigured) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Welcome to LifeOS</CardTitle>
          <CardDescription>
            Connect your Supabase project and run the SQL migrations in{" "}
            <code>supabase/migrations/</code> to activate your live dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/settings">View Configuration & Status</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/login">Go to Sign In</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>Unable to load dashboard</CardTitle>
          <CardDescription>{error || "Unexpected error"}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={fetchDashboard} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const timeZone = data.timezone || "Asia/Kolkata";
  const currency = data.currency || "INR";
  const firstName =
    data.profile?.full_name?.split(" ")[0] ||
    data.profile?.email?.split("@")[0] ||
    "there";

  const formattedClock = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(now);

  const isEmptyWorkspace =
    data.metrics.totalTasks === 0 &&
    data.metrics.activeGoals === 0 &&
    data.upcomingEvents.length === 0 &&
    data.metrics.monthlyExpenses === 0;

  const statCards = [
    {
      label: "Total Tasks",
      value: String(data.metrics.totalTasks),
      sub: `${data.metrics.totalTasks - data.metrics.completedTasks} remaining`,
      icon: ListChecks,
      color: "text-violet-400",
      href: "/tasks",
    },
    {
      label: "Completed Tasks",
      value: String(data.metrics.completedTasks),
      sub:
        data.metrics.totalTasks > 0
          ? `${Math.round(
              (data.metrics.completedTasks / data.metrics.totalTasks) * 100
            )}% completion`
          : "No tasks yet",
      icon: CheckCircle2,
      color: "text-emerald-400",
      href: "/tasks?view=completed",
    },
    {
      label: "Active Goals",
      value: String(data.metrics.activeGoals),
      sub: "In progress",
      icon: Target,
      color: "text-sky-400",
      href: "/goals",
    },
    {
      label: "Monthly Expenses",
      value: formatCurrency(data.metrics.monthlyExpenses, currency, {
        compact: data.metrics.monthlyExpenses >= 100000,
      }),
      sub: `Income: ${formatCurrency(data.metrics.monthlyIncome, currency, {
        compact: true,
      })}`,
      icon: Wallet,
      color: "text-amber-400",
      href: "/finance",
    },
    {
      label: "Habit Streak",
      value: `${data.metrics.habitStreak}d`,
      sub: "Best active streak",
      icon: Flame,
      color: "text-orange-400",
      href: "/habits",
    },
    {
      label: "Productivity Score",
      value: `${data.metrics.productivityScore}%`,
      sub: "Tasks, habits & goals",
      icon: Gauge,
      color: "text-purple-400",
      href: "/analytics",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {getGreeting(now, timeZone)}, {firstName}
          </h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>{formattedClock}</span>
            <span className="text-xs opacity-70">({timeZone})</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isEmptyWorkspace && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleLoadDemoData}
              disabled={seeding}
            >
              {seeding ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Database className="mr-1.5 h-4 w-4 text-primary" />
              )}
              Load Demo Data
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link href="/tasks?new=1">
              <Plus className="mr-1.5 h-4 w-4" />
              New Task
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/assistant">
              <Bot className="mr-1.5 h-4 w-4" />
              Ask AI Assistant
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="block group">
              <Card className="h-full hover:border-primary/40 hover:-translate-y-0.5">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      {card.label}
                    </span>
                    <Icon className={`h-4 w-4 ${card.color}`} />
                  </div>
                  <div className="mt-2.5 text-2xl font-bold tracking-tight">
                    {card.value}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground truncate">
                    {card.sub}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Main Analytics + AI Daily Insights */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base">Weekly Productivity</CardTitle>
              <CardDescription>
                Daily tasks & habit completions over the last 7 days
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-xs">
              <Link href="/analytics">
                Full Analytics <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weeklyProductivity}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "0.75rem",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Productivity Score"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fill="url(#scoreGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* AI-Generated Daily Insights */}
        <Card className="flex flex-col border-primary/30">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base">AI Daily Insights</CardTitle>
                  <CardDescription className="text-xs">
                    Personalized from your live data
                  </CardDescription>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={generateInsight}
                disabled={insightLoading}
                className="h-8 text-xs"
              >
                {insightLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col justify-between gap-4">
            {insight ? (
              <div className="prose-lifeos max-h-52 overflow-y-auto text-xs leading-relaxed text-muted-foreground">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {insight}
                </ReactMarkdown>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border/80 p-5 text-center">
                <Bot className="mb-2 h-7 w-7 text-primary/80" />
                <p className="text-xs font-medium">
                  {openaiConfigured
                    ? "Generate today's AI briefing"
                    : "OpenAI API key not configured"}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {openaiConfigured
                    ? "Analyze your open tasks, schedule, habits, and spending."
                    : "Add OPENAI_API_KEY to .env.local to unlock AI insights."}
                </p>
                <Button
                  size="sm"
                  className="mt-3 h-8 text-xs"
                  onClick={generateInsight}
                  disabled={insightLoading || !openaiConfigured}
                >
                  {insightLoading ? "Analyzing..." : "Generate Daily Insights"}
                </Button>
              </div>
            )}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Daily Momentum</span>
                <span className="font-semibold">{data.metrics.productivityScore}%</span>
              </div>
              <Progress value={data.metrics.productivityScore} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Tasks, Upcoming Events, Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's Tasks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base">Today&apos;s Tasks</CardTitle>
              <CardDescription>Due today or pending focus</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-xs">
              <Link href="/tasks">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.todayTasks.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                No tasks scheduled for today.{" "}
                <Link href="/tasks?new=1" className="text-primary hover:underline">
                  Add one
                </Link>
              </div>
            ) : (
              data.todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-2.5"
                >
                  <Checkbox
                    checked={task.status === "completed"}
                    onCheckedChange={() => toggleTask(task)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-medium ${
                        task.status === "completed"
                          ? "line-through text-muted-foreground"
                          : ""
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Badge
                        variant={
                          task.priority === "urgent"
                            ? "destructive"
                            : task.priority === "high"
                            ? "warning"
                            : "secondary"
                        }
                        className="h-4 px-1.5 text-[10px] capitalize"
                      >
                        {task.priority}
                      </Badge>
                      <span>{task.category}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Upcoming Events */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base">Upcoming Events</CardTitle>
              <CardDescription>Schedule in {timeZone}</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-xs">
              <Link href="/calendar">Calendar</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.upcomingEvents.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                No upcoming events.{" "}
                <Link href="/calendar" className="text-primary hover:underline">
                  Schedule one
                </Link>
              </div>
            ) : (
              data.upcomingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/40 p-2.5"
                >
                  <div
                    className="mt-1 h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: ev.color || "#7c3aed" }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{ev.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <CalendarDays className="h-3 w-3" />
                      <span>
                        {formatDateTimeInTimezone(ev.start_time, timeZone, {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        • {formatTimeInTimezone(ev.start_time, timeZone)}
                      </span>
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Activity</CardTitle>
            <CardDescription>Latest updates across your OS</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recentActivities.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                No recent activity yet. Start creating tasks, notes, or transactions.
              </div>
            ) : (
              data.recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-3 rounded-lg border border-border/50 bg-background/40 p-2.5"
                >
                  <Activity className="mt-0.5 h-4 w-4 text-primary shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{act.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {act.subtitle} •{" "}
                      {formatDateTimeInTimezone(act.timestamp, timeZone, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
