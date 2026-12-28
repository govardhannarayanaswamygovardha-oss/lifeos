"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  CheckCircle2,
  Edit2,
  Flame,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ListPageSkeleton } from "@/components/common/LoadingSkeletons";
import { getDateStringInTimezone } from "@/lib/date";
import type { HabitFrequency, HabitWithStats } from "@/types/database";

function shiftDate(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

export function HabitsClient({
  timezone = "Asia/Kolkata",
  openaiConfigured,
  supabaseConfigured = true,
}: {
  timezone?: string;
  openaiConfigured: boolean;
  supabaseConfigured?: boolean;
}) {
  const [habits, setHabits] = useState<HabitWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithStats | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HabitWithStats | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Health");
  const [frequency, setFrequency] = useState<HabitFrequency>("daily");
  const [targetPerWeek, setTargetPerWeek] = useState("7");
  const [color, setColor] = useState("#8b5cf6");

  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const todayStr = getDateStringInTimezone(new Date(), timezone);

  const fetchHabits = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/habits");
      if (!res.ok) throw new Error("Failed to load habits");
      const json = await res.json();
      setHabits(json.habits ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load habits");
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const openNew = () => {
    setEditingHabit(null);
    setTitle("");
    setDescription("");
    setCategory("Health");
    setFrequency("daily");
    setTargetPerWeek("7");
    setColor("#8b5cf6");
    setDialogOpen(true);
  };

  const openEdit = (h: HabitWithStats) => {
    setEditingHabit(h);
    setTitle(h.title);
    setDescription(h.description || "");
    setCategory(h.category || "Health");
    setFrequency(h.frequency);
    setTargetPerWeek(String(h.target_per_week));
    setColor(h.color || "#8b5cf6");
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        frequency,
        target_per_week: Number(targetPerWeek) || 7,
        color,
      };
      const res = await fetch(
        editingHabit ? `/api/habits/${editingHabit.id}` : "/api/habits",
        {
          method: editingHabit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) throw new Error("Failed to save habit");
      toast.success(editingHabit ? "Habit updated" : "Habit created");
      setDialogOpen(false);
      fetchHabits();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = async (
    habitId: string,
    dateStr: string,
    currentlyDone: boolean
  ) => {
    try {
      const res = await fetch(`/api/habits/${habitId}/logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          log_date: dateStr,
          completed: !currentlyDone,
        }),
      });
      if (!res.ok) throw new Error("Failed to update habit log");
      fetchHabits();
    } catch {
      toast.error("Could not update habit check-in");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/habits/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete habit");
      toast.success("Habit deleted");
      setDeleteTarget(null);
      fetchHabits();
    } catch {
      toast.error("Could not delete habit");
    }
  };

  const getAiRecommendations = async () => {
    if (!openaiConfigured) {
      toast.error("Configure OPENAI_API_KEY in .env.local for AI recommendations.");
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "habits" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to get recommendations");
      setAiAdvice(json.insight);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI request failed");
    } finally {
      setAiLoading(false);
    }
  };

  // Last 7 days headers + 84-day heatmap matrix
  const last7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => shiftDate(todayStr, i - 6)),
    [todayStr]
  );

  const heatmapDays = useMemo(() => {
    return Array.from({ length: 84 }, (_, i) => {
      const dateStr = shiftDate(todayStr, i - 83);
      const count = habits.reduce(
        (acc, h) =>
          acc +
          (h.logs.some((l) => l.completed && l.log_date === dateStr) ? 1 : 0),
        0
      );
      return { dateStr, count };
    });
  }, [habits, todayStr]);

  if (loading) return <ListPageSkeleton rows={4} />;

  const completedTodayCount = habits.filter((h) => h.completedToday).length;
  const bestStreak = habits.reduce((m, h) => Math.max(m, h.longestStreak), 0);
  const avgRate =
    habits.length > 0
      ? Math.round(
          habits.reduce((s, h) => s + h.completionRate, 0) / habits.length
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Habit Tracker</h1>
          <p className="text-sm text-muted-foreground">
            Build unstoppable consistency with daily check-ins, streaks, and heatmaps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={getAiRecommendations}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 h-4 w-4 text-primary" />
            )}
            AI Habit Coach
          </Button>
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Habit
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Today&apos;s Check-ins</p>
              <p className="mt-1 text-2xl font-bold">
                {completedTodayCount} / {habits.length}
              </p>
            </div>
            <CheckCircle2 className="h-7 w-7 text-emerald-400" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">All-Time Best Streak</p>
              <p className="mt-1 text-2xl font-bold">{bestStreak} days</p>
            </div>
            <Trophy className="h-7 w-7 text-amber-400" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">30-Day Consistency</span>
              <span className="font-bold">{avgRate}%</span>
            </div>
            <Progress value={avgRate} className="mt-3" />
          </CardContent>
        </Card>
      </div>

      {aiAdvice && (
        <Card className="border-primary/40 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Habit Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="prose-lifeos text-sm text-muted-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiAdvice}</ReactMarkdown>
          </CardContent>
        </Card>
      )}

      {/* Calendar Heatmap (12 weeks) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">12-Week Consistency Heatmap</CardTitle>
          <CardDescription>
            Daily habit completions across the past 84 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-12 sm:grid-cols-14 md:grid-cols-21 lg:grid-cols-28 gap-1.5">
            {heatmapDays.map((cell) => {
              const ratio =
                habits.length > 0 ? cell.count / habits.length : 0;
              const bgClass =
                cell.count === 0
                  ? "bg-muted/70"
                  : ratio < 0.4
                  ? "bg-violet-500/30"
                  : ratio < 0.75
                  ? "bg-violet-500/65"
                  : "bg-violet-500";
              return (
                <div
                  key={cell.dateStr}
                  title={`${cell.dateStr}: ${cell.count}/${habits.length} completed`}
                  className={`h-4 w-full rounded-sm ${bgClass} transition-colors`}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Habits List */}
      {habits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No habits tracked yet"
          description="Create daily or weekly habits to build streaks and track consistency."
          action={
            <Button onClick={openNew}>
              <Plus className="mr-1.5 h-4 w-4" />
              Add First Habit
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {habits.map((habit) => {
            const logDates = new Set(
              habit.logs.filter((l) => l.completed).map((l) => l.log_date)
            );
            return (
              <Card key={habit.id}>
                <CardContent className="p-4 space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: habit.color || "#8b5cf6" }}
                        />
                        <h3 className="font-semibold">{habit.title}</h3>
                        <Badge variant="outline">{habit.category}</Badge>
                        <Badge variant="secondary" className="gap-1">
                          <Flame className="h-3 w-3 text-orange-400" />
                          {habit.currentStreak}d streak
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Weekly: {habit.weeklyCount}/{habit.target_per_week} • 30-day:{" "}
                        {habit.completionRate}% • Best: {habit.longestStreak}d
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={habit.completedToday ? "secondary" : "default"}
                        onClick={() =>
                          toggleDay(habit.id, todayStr, habit.completedToday)
                        }
                      >
                        {habit.completedToday ? "Checked In Today" : "Check In Today"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(habit)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="hover:text-destructive"
                        onClick={() => setDeleteTarget(habit)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Last 7 days quick toggle strip */}
                  <div className="grid grid-cols-7 gap-2">
                    {last7Days.map((dayStr) => {
                      const done = logDates.has(dayStr);
                      const label = new Intl.DateTimeFormat("en-US", {
                        weekday: "short",
                        timeZone: "UTC",
                      }).format(new Date(`${dayStr}T12:00:00Z`));
                      return (
                        <button
                          key={dayStr}
                          type="button"
                          onClick={() => toggleDay(habit.id, dayStr, done)}
                          className={`flex flex-col items-center rounded-lg border py-1.5 text-xs transition-colors ${
                            done
                              ? "border-primary/60 bg-primary/20 text-foreground"
                              : "border-border/60 bg-background/40 text-muted-foreground hover:border-primary/40"
                          }`}
                        >
                          <span className="text-[10px]">{label}</span>
                          <span className="font-semibold">
                            {Number(dayStr.slice(8, 10))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Habit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingHabit ? "Edit Habit" : "Add Habit"}</DialogTitle>
            <DialogDescription>
              Track daily or weekly routines to grow your productivity score.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="hab-title">Habit Name</Label>
              <Input
                id="hab-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Read 20 pages before bed"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hab-desc">Description</Label>
              <Textarea
                id="hab-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional trigger or cue..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Health", "Learning", "Productivity", "Mindfulness", "Finance"].map(
                      (c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Frequency</Label>
                <Select
                  value={frequency}
                  onValueChange={(v) => setFrequency(v as HabitFrequency)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekdays">Weekdays</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hab-target">Target / Week</Label>
                <Input
                  id="hab-target"
                  type="number"
                  min={1}
                  max={7}
                  value={targetPerWeek}
                  onChange={(e) => setTargetPerWeek(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Accent Color</Label>
              <Select value={color} onValueChange={setColor}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="#8b5cf6">Purple</SelectItem>
                  <SelectItem value="#10b981">Emerald</SelectItem>
                  <SelectItem value="#f59e0b">Amber</SelectItem>
                  <SelectItem value="#0ea5e9">Sky</SelectItem>
                  <SelectItem value="#f43f5e">Rose</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingHabit ? "Save Changes" : "Create Habit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Habit"
        description={`Delete "${deleteTarget?.title}" and its entire check-in history?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}
