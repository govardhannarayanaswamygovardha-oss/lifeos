"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Edit2,
  Filter,
  Loader2,
  Plus,
  Repeat,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ListPageSkeleton } from "@/components/common/LoadingSkeletons";
import {
  formatDateTimeInTimezone,
  fromLocalDateTimeWithTimezone,
  getDateStringInTimezone,
  toDatetimeLocalInput,
} from "@/lib/date";
import type {
  RecurrenceRule,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/types/database";

type TaskView = "all" | "today" | "upcoming" | "completed" | "overdue";
type SortBy = "due_date" | "priority" | "created_at";

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const CATEGORIES = [
  "General",
  "Work",
  "Engineering",
  "Study",
  "Health",
  "Finance",
  "Personal",
  "Career",
];

export function TasksClient({
  timezone = "Asia/Kolkata",
  supabaseConfigured = true,
}: {
  timezone?: string;
  supabaseConfigured?: boolean;
}) {
  const searchParams = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<TaskView>(
    (searchParams.get("view") as TaskView) || "all"
  );
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortBy>("due_date");

  const [dialogOpen, setDialogOpen] = useState(searchParams.get("new") === "1");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [category, setCategory] = useState("General");
  const [dueLocal, setDueLocal] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>("daily");
  const [estimatedMinutes, setEstimatedMinutes] = useState("");

  const fetchTasks = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/tasks");
      if (!res.ok) throw new Error("Failed to load tasks");
      const json = await res.json();
      setTasks(json.tasks ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load tasks");
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const openNewDialog = () => {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setStatus("todo");
    setPriority("medium");
    setCategory("General");
    setDueLocal("");
    setIsRecurring(false);
    setRecurrenceRule("daily");
    setEstimatedMinutes("");
    setDialogOpen(true);
  };

  const openEditDialog = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || "");
    setStatus(task.status);
    setPriority(task.priority);
    setCategory(task.category || "General");
    setDueLocal(toDatetimeLocalInput(task.due_date, timezone));
    setIsRecurring(task.is_recurring);
    setRecurrenceRule(task.recurrence_rule || "daily");
    setEstimatedMinutes(task.estimated_minutes ? String(task.estimated_minutes) : "");
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Task title is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        category,
        due_date: dueLocal
          ? fromLocalDateTimeWithTimezone(dueLocal, timezone)
          : null,
        is_recurring: isRecurring,
        recurrence_rule: isRecurring ? recurrenceRule : null,
        estimated_minutes: estimatedMinutes ? Number(estimatedMinutes) : null,
      };

      const res = await fetch(
        editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks",
        {
          method: editingTask ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to save task");
      }

      toast.success(editingTask ? "Task updated" : "Task created");
      setDialogOpen(false);
      fetchTasks();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleCompleted = async (task: Task) => {
    const nextStatus: TaskStatus =
      task.status === "completed" ? "todo" : "completed";
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update task");
      const data = await res.json();
      if (data.spawnedNextTask) {
        toast.success("Completed! Next recurring task scheduled.");
      } else {
        toast.success(
          nextStatus === "completed" ? "Task completed" : "Task reopened"
        );
      }
      fetchTasks();
    } catch {
      toast.error("Could not update task");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/tasks/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete task");
      toast.success("Task deleted");
      setDeleteTarget(null);
      fetchTasks();
    } catch {
      toast.error("Could not delete task");
    }
  };

  const todayStr = getDateStringInTimezone(new Date(), timezone);
  const nowMs = Date.now();

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        const dueDay = t.due_date
          ? getDateStringInTimezone(new Date(t.due_date), timezone)
          : null;
        const isOverdue =
          t.status !== "completed" &&
          t.status !== "cancelled" &&
          t.due_date &&
          new Date(t.due_date).getTime() < nowMs;

        if (view === "today" && dueDay !== todayStr) return false;
        if (
          view === "upcoming" &&
          (!dueDay || dueDay <= todayStr || t.status === "completed")
        )
          return false;
        if (view === "completed" && t.status !== "completed") return false;
        if (view === "overdue" && !isOverdue) return false;

        if (priorityFilter !== "all" && t.priority !== priorityFilter)
          return false;
        if (categoryFilter !== "all" && t.category !== categoryFilter)
          return false;

        if (search.trim()) {
          const q = search.toLowerCase();
          if (
            !t.title.toLowerCase().includes(q) &&
            !(t.description || "").toLowerCase().includes(q) &&
            !t.category.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "priority") {
          return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        }
        if (sortBy === "created_at") {
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        }
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      });
  }, [tasks, view, priorityFilter, categoryFilter, search, sortBy, timezone, todayStr, nowMs]);

  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const progressPct =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  if (loading) return <ListPageSkeleton rows={6} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Task Management</h1>
          <p className="text-sm text-muted-foreground">
            Organize priorities, recurring routines, and deadlines.
          </p>
        </div>
        <Button onClick={openNewDialog}>
          <Plus className="mr-1.5 h-4 w-4" />
          New Task
        </Button>
      </div>

      {/* Progress Tracking */}
      <Card>
        <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 flex-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Overall Completion Progress</span>
              <span className="text-muted-foreground">
                {completedCount} of {tasks.length} tasks completed ({progressPct}%)
              </span>
            </div>
            <Progress value={progressPct} />
          </div>
        </CardContent>
      </Card>

      {/* Views + Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={view} onValueChange={(v) => setView(v as TaskView)}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="all">All ({tasks.length})</TabsTrigger>
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="overdue">Overdue</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[130px]">
              <Filter className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[135px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
            <SelectTrigger className="w-[135px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="due_date">Sort: Due Date</SelectItem>
              <SelectItem value="priority">Sort: Priority</SelectItem>
              <SelectItem value="created_at">Sort: Newest</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks match this view"
          description="Create a new task or adjust your filters to see more items."
          action={
            <Button onClick={openNewDialog}>
              <Plus className="mr-1.5 h-4 w-4" />
              Create Task
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const isOverdue =
              task.status !== "completed" &&
              task.due_date &&
              new Date(task.due_date).getTime() < nowMs;

            return (
              <Card
                key={task.id}
                className="hover:border-primary/40 transition-colors"
              >
                <CardContent className="flex items-start gap-3 p-4">
                  <Checkbox
                    checked={task.status === "completed"}
                    onCheckedChange={() => toggleCompleted(task)}
                    className="mt-1"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`font-medium ${
                          task.status === "completed"
                            ? "line-through text-muted-foreground"
                            : ""
                        }`}
                      >
                        {task.title}
                      </h3>
                      <Badge
                        variant={
                          task.priority === "urgent"
                            ? "destructive"
                            : task.priority === "high"
                            ? "warning"
                            : task.priority === "medium"
                            ? "default"
                            : "secondary"
                        }
                        className="capitalize"
                      >
                        {task.priority}
                      </Badge>
                      <Badge variant="outline">{task.category}</Badge>
                      {task.status === "in_progress" && (
                        <Badge variant="default">In Progress</Badge>
                      )}
                      {task.is_recurring && task.recurrence_rule && (
                        <Badge variant="secondary" className="gap-1">
                          <Repeat className="h-3 w-3" />
                          {task.recurrence_rule}
                        </Badge>
                      )}
                    </div>
                    {task.description && (
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                      {task.due_date && (
                        <span
                          className={`flex items-center gap-1 ${
                            isOverdue ? "text-destructive font-medium" : ""
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDateTimeInTimezone(task.due_date, timezone)}
                          {isOverdue && " (Overdue)"}
                        </span>
                      )}
                      {task.estimated_minutes && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {task.estimated_minutes} min
                        </span>
                      )}
                      {task.completed_at && (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Done
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(task)}
                      aria-label="Edit task"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteTarget(task)}
                      aria-label="Delete task"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create/Edit Task Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTask ? "Edit Task" : "Create Task"}</DialogTitle>
            <DialogDescription>
              Tasks are saved directly to your LifeOS PostgreSQL workspace.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="task-title">Title</Label>
              <Input
                id="task-title"
                required
                placeholder="e.g. Complete system architecture doc"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-desc">Description</Label>
              <Textarea
                id="task-desc"
                placeholder="Optional notes, subtasks, or links..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as TaskStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select
                  value={priority}
                  onValueChange={(v) => setPriority(v as TaskPriority)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="task-due">Due Date ({timezone})</Label>
                <Input
                  id="task-due"
                  type="datetime-local"
                  value={dueLocal}
                  onChange={(e) => setDueLocal(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="task-est">Estimated Minutes</Label>
                <Input
                  id="task-est"
                  type="number"
                  min={1}
                  max={1440}
                  placeholder="45"
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border/80 p-3">
              <div>
                <p className="text-sm font-medium">Recurring Task</p>
                <p className="text-xs text-muted-foreground">
                  Automatically schedule the next occurrence when completed
                </p>
              </div>
              <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
            </div>

            {isRecurring && (
              <div className="space-y-1.5">
                <Label>Repeat Cadence</Label>
                <Select
                  value={recurrenceRule}
                  onValueChange={(v) => setRecurrenceRule(v as RecurrenceRule)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekdays">Weekdays (Mon–Fri)</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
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
                {editingTask ? "Save Changes" : "Create Task"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Task"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}
