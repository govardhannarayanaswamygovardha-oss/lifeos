"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, RefreshCw } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { DashboardSkeleton } from "@/components/common/LoadingSkeletons";
import { formatCurrency } from "@/lib/currency";

interface AnalyticsPayload {
  currency: string;
  timezone: string;
  dailyProductivity: Array<{
    date: string;
    tasks: number;
    habits: number;
    score: number;
  }>;
  weeklyProductivity: Array<{ week: string; tasks: number; habits: number }>;
  monthlyTrends: Array<{
    month: string;
    tasksCompleted: number;
    income: number;
    expense: number;
    netSavings: number;
  }>;
  taskStats: {
    total: number;
    todo: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    byPriority: Array<{ priority: string; count: number }>;
  };
  expenseBreakdown: Array<{ category: string; amount: number }>;
  goalProgress: Array<{ title: string; progress: number; status: string }>;
  habitConsistency: Array<{ title: string; rate: number; streak: number }>;
  savingsProgress: Array<{
    name: string;
    saved: number;
    target: number;
    percent: number;
  }>;
}

const COLORS = [
  "#8b5cf6",
  "#10b981",
  "#0ea5e9",
  "#f59e0b",
  "#f43f5e",
  "#6366f1",
];

export function AnalyticsClient({
  supabaseConfigured = true,
}: {
  supabaseConfigured?: boolean;
}) {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analytics");
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to load analytics");
      }
      const json: AnalyticsPayload = await res.json();
      setData(json);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Analytics error";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) return <DashboardSkeleton />;

  if (!supabaseConfigured) {
    return (
      <EmptyState
        icon={BarChart3}
        title="Connect Supabase to view live analytics"
        description="Configure your Supabase URL and keys in environment variables to track productivity, habits, goals, and finance trends."
        action={
          <Button asChild variant="outline">
            <Link href="/settings">Open Settings</Link>
          </Button>
        }
      />
    );
  }

  if (error || !data) {
    return (
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>Unable to load analytics</CardTitle>
          <CardDescription>{error || "Unexpected error"}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={fetchAnalytics} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const completionRate =
    data.taskStats.total > 0
      ? Math.round((data.taskStats.completed / data.taskStats.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Advanced Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Deep visibility into productivity, habits, goals, and financial trends.
        </p>
      </div>

      {/* Productivity Trends (Daily / Weekly / Monthly) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Productivity Velocity</CardTitle>
          <CardDescription>
            Switch between daily, weekly, and monthly productivity views
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="daily">
            <TabsList>
              <TabsTrigger value="daily">Daily (14d)</TabsTrigger>
              <TabsTrigger value="weekly">Weekly (6w)</TabsTrigger>
              <TabsTrigger value="monthly">Monthly (6m)</TabsTrigger>
            </TabsList>

            <TabsContent value="daily" className="h-72 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.dailyProductivity}>
                  <defs>
                    <linearGradient id="anaDaily" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    name="Score"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                    fill="url(#anaDaily)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </TabsContent>

            <TabsContent value="weekly" className="h-72 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.weeklyProductivity}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis dataKey="week" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                    }}
                  />
                  <Bar dataKey="tasks" name="Tasks Done" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="habits" name="Habit Check-ins" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </TabsContent>

            <TabsContent value="monthly" className="h-72 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthlyTrends}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="tasksCompleted"
                    name="Tasks Completed"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                  />
                </LineChart>
              </ResponsiveContainer>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Task Stats + Goal Progress + Habit Consistency */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Task Completion Statistics</CardTitle>
            <CardDescription>
              {data.taskStats.completed} / {data.taskStats.total} completed (
              {completionRate}%)
            </CardDescription>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.taskStats.byPriority}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="priority" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "0.75rem",
                  }}
                />
                <Bar dataKey="count" name="Tasks" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Goal Progress</CardTitle>
            <CardDescription>Completion % across personal goals</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-60 overflow-y-auto">
            {data.goalProgress.length === 0 ? (
              <p className="text-xs text-muted-foreground">No goals yet.</p>
            ) : (
              data.goalProgress.map((g, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium truncate">{g.title}</span>
                    <span>{g.progress}%</span>
                  </div>
                  <Progress value={g.progress} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Habit Consistency</CardTitle>
            <CardDescription>30-day completion rate per habit</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-60 overflow-y-auto">
            {data.habitConsistency.length === 0 ? (
              <p className="text-xs text-muted-foreground">No habits yet.</p>
            ) : (
              data.habitConsistency.map((h, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium truncate">{h.title}</span>
                    <span>
                      {h.rate}% ({h.streak}d)
                    </span>
                  </div>
                  <Progress value={h.rate} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Finance Analytics: Income Trends, Expense Breakdown, Savings Progress */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Income & Expense Trends (6 Months)
            </CardTitle>
            <CardDescription>
              Cashflow & net savings in {data.currency}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip
                  formatter={(v) => formatCurrency(Number(v), data.currency)}
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "0.75rem",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#10b981"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  name="Expenses"
                  stroke="#f43f5e"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="netSavings"
                  name="Net Savings"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Expense Breakdown</CardTitle>
            <CardDescription>All-time distribution by category</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {data.expenseBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No expenses recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.expenseBreakdown}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={80}
                  >
                    {data.expenseBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => formatCurrency(Number(v), data.currency)}
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Savings Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Savings Goals Progress</CardTitle>
          <CardDescription>Current saved vs target reserves</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.savingsProgress.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No savings goals configured yet.
            </p>
          ) : (
            data.savingsProgress.map((s, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/70 p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-sm font-medium">
                  <span className="truncate">{s.name}</span>
                  <span>{s.percent}%</span>
                </div>
                <Progress value={s.percent} />
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(s.saved, data.currency)} /{" "}
                  {formatCurrency(s.target, data.currency)}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
