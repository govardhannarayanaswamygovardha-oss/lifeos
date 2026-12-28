"use client";

import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Calendar,
  CheckCircle2,
  Edit2,
  Loader2,
  Plus,
  Sparkles,
  Target,
  Trash2,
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
import { Checkbox } from "@/components/ui/checkbox";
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
import type { Goal, GoalMilestone, GoalStatus } from "@/types/database";

const GOAL_CATEGORIES = [
  "Personal",
  "Career",
  "Finance",
  "Health",
  "Learning",
  "Creative",
];

export function GoalsClient({
  openaiConfigured,
  supabaseConfigured = true,
}: {
  openaiConfigured: boolean;
  supabaseConfigured?: boolean;
}) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Personal");
  const [targetDate, setTargetDate] = useState("");
  const [status, setStatus] = useState<GoalStatus>("active");
  const [progress, setProgress] = useState("0");
  const [initialMilestones, setInitialMilestones] = useState("");

  const [newMilestoneByGoal, setNewMilestoneByGoal] = useState<
    Record<string, string>
  >({});
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const fetchGoals = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/goals");
      if (!res.ok) throw new Error("Failed to load goals");
      const json = await res.json();
      setGoals(json.goals ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load goals");
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const openNew = () => {
    setEditingGoal(null);
    setTitle("");
    setDescription("");
    setCategory("Personal");
    setTargetDate("");
    setStatus("active");
    setProgress("0");
    setInitialMilestones("");
    setDialogOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditingGoal(g);
    setTitle(g.title);
    setDescription(g.description || "");
    setCategory(g.category || "Personal");
    setTargetDate(g.target_date || "");
    setStatus(g.status);
    setProgress(String(g.progress));
    setInitialMilestones("");
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const milestones = initialMilestones
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((m) => ({ title: m }));

      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        target_date: targetDate || null,
        status,
        progress: Number(progress) || 0,
        ...(editingGoal ? {} : { milestones }),
      };

      const res = await fetch(
        editingGoal ? `/api/goals/${editingGoal.id}` : "/api/goals",
        {
          method: editingGoal ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) throw new Error("Failed to save goal");
      toast.success(editingGoal ? "Goal updated" : "Goal created");
      setDialogOpen(false);
      fetchGoals();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const addMilestone = async (goalId: string) => {
    const msTitle = (newMilestoneByGoal[goalId] || "").trim();
    if (!msTitle) return;
    try {
      const res = await fetch(`/api/goals/${goalId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: msTitle }),
      });
      if (!res.ok) throw new Error("Failed to add milestone");
      setNewMilestoneByGoal((prev) => ({ ...prev, [goalId]: "" }));
      fetchGoals();
    } catch {
      toast.error("Could not add milestone");
    }
  };

  const toggleMilestone = async (ms: GoalMilestone) => {
    try {
      const res = await fetch(`/api/goals/milestones/${ms.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: !ms.is_completed }),
      });
      if (!res.ok) throw new Error("Failed to update milestone");
      fetchGoals();
    } catch {
      toast.error("Could not update milestone");
    }
  };

  const deleteMilestone = async (msId: string) => {
    try {
      const res = await fetch(`/api/goals/milestones/${msId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete milestone");
      fetchGoals();
    } catch {
      toast.error("Could not delete milestone");
    }
  };

  const confirmDeleteGoal = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/goals/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete goal");
      toast.success("Goal deleted");
      setDeleteTarget(null);
      fetchGoals();
    } catch {
      toast.error("Could not delete goal");
    }
  };

  const generateGoalSuggestions = async () => {
    if (!openaiConfigured) {
      toast.error("Configure OPENAI_API_KEY in .env.local for AI recommendations.");
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "goals" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to generate suggestions");
      setAiSuggestion(json.insight);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI request failed");
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) return <ListPageSkeleton rows={4} />;

  const activeGoals = goals.filter((g) => g.status === "active").length;
  const completedGoals = goals.filter((g) => g.status === "completed").length;
  const avgProgress =
    goals.length > 0
      ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Goals & Milestones</h1>
          <p className="text-sm text-muted-foreground">
            Break long-term ambitions into measurable milestones.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={generateGoalSuggestions}
            disabled={aiLoading}
          >
            {aiLoading ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 h-4 w-4 text-primary" />
            )}
            AI Goal Suggestions
          </Button>
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Goal
          </Button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Active Goals</p>
            <p className="mt-1 text-2xl font-bold">{activeGoals}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Completed Goals</p>
            <p className="mt-1 text-2xl font-bold text-emerald-400">
              {completedGoals}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Average Progress</p>
            <div className="mt-2 flex items-center gap-3">
              <Progress value={avgProgress} className="flex-1" />
              <span className="text-sm font-bold">{avgProgress}%</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {aiSuggestion && (
        <Card className="border-primary/40 bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Goal Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="prose-lifeos text-sm text-muted-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {aiSuggestion}
            </ReactMarkdown>
          </CardContent>
        </Card>
      )}

      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals created yet"
          description="Set your first personal or career goal and add milestones to track progress."
          action={
            <Button onClick={openNew}>
              <Plus className="mr-1.5 h-4 w-4" />
              Create Your First Goal
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {goals.map((goal) => {
            const milestones = goal.milestones ?? [];
            return (
              <Card key={goal.id} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-lg">{goal.title}</CardTitle>
                        <Badge
                          variant={
                            goal.status === "completed" ? "success" : "default"
                          }
                          className="capitalize"
                        >
                          {goal.status}
                        </Badge>
                        <Badge variant="outline">{goal.category}</Badge>
                      </div>
                      {goal.description && (
                        <CardDescription>{goal.description}</CardDescription>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(goal)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="hover:text-destructive"
                        onClick={() => setDeleteTarget(goal)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        {goal.target_date ? (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" /> Target:{" "}
                            {goal.target_date}
                          </span>
                        ) : (
                          "No target date"
                        )}
                      </span>
                      <span className="font-semibold">{goal.progress}%</span>
                    </div>
                    <Progress value={goal.progress} />
                  </div>

                  {/* Milestones */}
                  <div className="space-y-2 rounded-xl border border-border/60 bg-background/40 p-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Milestones ({milestones.filter((m) => m.is_completed).length}/
                      {milestones.length})
                    </p>
                    {milestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Checkbox
                            checked={ms.is_completed}
                            onCheckedChange={() => toggleMilestone(ms)}
                          />
                          <span
                            className={`truncate text-xs ${
                              ms.is_completed
                                ? "line-through text-muted-foreground"
                                : ""
                            }`}
                          >
                            {ms.title}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMilestone(ms.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <Input
                        placeholder="Add milestone..."
                        className="h-8 text-xs"
                        value={newMilestoneByGoal[goal.id] || ""}
                        onChange={(e) =>
                          setNewMilestoneByGoal((prev) => ({
                            ...prev,
                            [goal.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addMilestone(goal.id);
                          }
                        }}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 text-xs"
                        onClick={() => addMilestone(goal.id)}
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Goal Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingGoal ? "Edit Goal" : "Create Goal"}</DialogTitle>
            <DialogDescription>
              Milestones automatically calculate goal completion percentage.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="goal-title">Goal Title</Label>
              <Input
                id="goal-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Build 6-Month Emergency Fund"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-desc">Description</Label>
              <Textarea
                id="goal-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Why this goal matters..."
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
                    {GOAL_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as GoalStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="goal-target">Target Date</Label>
                <Input
                  id="goal-target"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>
            </div>

            {editingGoal ? (
              <div className="space-y-1.5">
                <Label htmlFor="goal-progress">Progress (%)</Label>
                <Input
                  id="goal-progress"
                  type="number"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(e.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="goal-ms">Initial Milestones (one per line)</Label>
                <Textarea
                  id="goal-ms"
                  value={initialMilestones}
                  onChange={(e) => setInitialMilestones(e.target.value)}
                  placeholder={"Define requirements\nShip first prototype\nReview metrics"}
                />
              </div>
            )}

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
                {editingGoal ? "Save Changes" : "Create Goal"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Goal"
        description={`Delete "${deleteTarget?.title}" and all of its milestones?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteGoal}
      />
    </div>
  );
}
