"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit2,
  Loader2,
  MapPin,
  Plus,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ListPageSkeleton } from "@/components/common/LoadingSkeletons";
import {
  formatDateTimeInTimezone,
  formatTimeInTimezone,
  fromLocalDateTimeWithTimezone,
  getDateStringInTimezone,
  toDatetimeLocalInput,
} from "@/lib/date";
import type { CalendarEvent, Task } from "@/types/database";

type CalendarViewMode = "month" | "week" | "day";

const EVENT_COLORS = [
  { label: "Violet", value: "#7c3aed" },
  { label: "Indigo", value: "#4f46e5" },
  { label: "Emerald", value: "#10b981" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Rose", value: "#f43f5e" },
  { label: "Sky", value: "#0ea5e9" },
];

function shiftYmd(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
}

export function CalendarClient({
  timezone = "Asia/Kolkata",
  supabaseConfigured = true,
}: {
  timezone?: string;
  supabaseConfigured?: boolean;
}) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getDateStringInTimezone(new Date(), timezone)
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);
  const [saving, setSaving] = useState(false);

  // Event form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startLocal, setStartLocal] = useState("");
  const [endLocal, setEndLocal] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("Personal");
  const [color, setColor] = useState("#7c3aed");
  const [reminderMinutes, setReminderMinutes] = useState("15");
  const [linkedTaskId, setLinkedTaskId] = useState<string>("none");

  const fetchData = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [evRes, taskRes] = await Promise.all([
        fetch("/api/events"),
        fetch("/api/tasks"),
      ]);
      if (!evRes.ok) throw new Error("Failed to load events");
      const evJson = await evRes.json();
      setEvents(evJson.events ?? []);
      if (taskRes.ok) {
        const tJson = await taskRes.json();
        setTasks((tJson.tasks ?? []).filter((t: Task) => t.status !== "completed"));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load calendar");
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openNewEvent = (dateYmd = selectedDate, presetTask?: Task) => {
    setEditingEvent(null);
    setTitle(presetTask ? presetTask.title : "");
    setDescription(presetTask ? presetTask.description || "" : "");
    setStartLocal(`${dateYmd}T09:00`);
    const durationMin = presetTask?.estimated_minutes || 60;
    const endHour = 9 + Math.floor(durationMin / 60);
    const endMin = durationMin % 60;
    setEndLocal(
      `${dateYmd}T${String(Math.min(23, endHour)).padStart(2, "0")}:${String(
        endMin
      ).padStart(2, "0")}`
    );
    setLocation("");
    setCategory(presetTask?.category || "Personal");
    setColor("#7c3aed");
    setReminderMinutes("15");
    setLinkedTaskId(presetTask ? presetTask.id : "none");
    setDialogOpen(true);
  };

  const openEditEvent = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setDescription(ev.description || "");
    setStartLocal(toDatetimeLocalInput(ev.start_time, timezone));
    setEndLocal(toDatetimeLocalInput(ev.end_time, timezone));
    setLocation(ev.location || "");
    setCategory(ev.category || "Personal");
    setColor(ev.color || "#7c3aed");
    setReminderMinutes(String(ev.reminder_minutes ?? 15));
    setLinkedTaskId(ev.task_id || "none");
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startLocal || !endLocal) {
      toast.error("Title, start time, and end time are required");
      return;
    }
    const startIso = fromLocalDateTimeWithTimezone(startLocal, timezone);
    const endIso = fromLocalDateTimeWithTimezone(endLocal, timezone);
    if (new Date(endIso).getTime() < new Date(startIso).getTime()) {
      toast.error("End time must be after start time");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        start_time: startIso,
        end_time: endIso,
        location: location.trim(),
        category,
        color,
        reminder_minutes: Number(reminderMinutes) || 0,
        task_id: linkedTaskId !== "none" ? linkedTaskId : null,
      };

      const res = await fetch(
        editingEvent ? `/api/events/${editingEvent.id}` : "/api/events",
        {
          method: editingEvent ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to save event");
      }

      toast.success(editingEvent ? "Event updated" : "Event scheduled");
      setDialogOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/events/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete event");
      toast.success("Event deleted");
      setDeleteTarget(null);
      fetchData();
    } catch {
      toast.error("Could not delete event");
    }
  };

  // Group events by YYYY-MM-DD in user timezone
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const day = getDateStringInTimezone(new Date(ev.start_time), timezone);
      const list = map.get(day) ?? [];
      list.push(ev);
      map.set(day, list);
    }
    return map;
  }, [events, timezone]);

  // Month grid calculation
  const [selYear, selMonth] = selectedDate.split("-").map(Number);
  const firstOfMonth = new Date(Date.UTC(selYear, selMonth - 1, 1));
  const startDayOfWeek = firstOfMonth.getUTCDay(); // 0=Sun
  const monthGridStart = shiftYmd(
    `${selYear}-${String(selMonth).padStart(2, "0")}-01`,
    -startDayOfWeek
  );
  const monthCells = Array.from({ length: 42 }, (_, i) =>
    shiftYmd(monthGridStart, i)
  );

  // Week grid calculation (Sun-Sat around selectedDate)
  const selectedUtc = new Date(`${selectedDate}T12:00:00Z`);
  const weekStart = shiftYmd(selectedDate, -selectedUtc.getUTCDay());
  const weekDays = Array.from({ length: 7 }, (_, i) => shiftYmd(weekStart, i));

  const selectedDayEvents = eventsByDate.get(selectedDate) ?? [];
  const upcomingEvents = events
    .filter((e) => new Date(e.end_time).getTime() >= Date.now())
    .slice(0, 6);

  const navigatePeriod = (dir: -1 | 1) => {
    if (viewMode === "day") {
      setSelectedDate(shiftYmd(selectedDate, dir));
    } else if (viewMode === "week") {
      setSelectedDate(shiftYmd(selectedDate, dir * 7));
    } else {
      const d = new Date(Date.UTC(selYear, selMonth - 1 + dir, 1));
      setSelectedDate(d.toISOString().slice(0, 10));
    }
  };

  const periodTitle = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    ...(viewMode === "day" ? { day: "numeric", weekday: "short" } : {}),
    timeZone: "UTC",
  }).format(new Date(`${selectedDate}T12:00:00Z`));

  if (loading) return <ListPageSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Calendar & Schedule</h1>
          <p className="text-sm text-muted-foreground">
            Timezone-aware scheduling in <span className="font-medium">{timezone}</span>
          </p>
        </div>
        <Button onClick={() => openNewEvent(selectedDate)}>
          <Plus className="mr-1.5 h-4 w-4" />
          New Event
        </Button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigatePeriod(-1)}
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setSelectedDate(getDateStringInTimezone(new Date(), timezone))
            }
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigatePeriod(1)}
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="ml-2 text-base font-semibold">{periodTitle}</h2>
        </div>

        <Tabs
          value={viewMode}
          onValueChange={(v) => setViewMode(v as CalendarViewMode)}
        >
          <TabsList>
            <TabsTrigger value="month">Month</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="day">Day</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Calendar Canvas */}
        <Card className="lg:col-span-2 overflow-hidden">
          <CardContent className="p-4">
            {viewMode === "month" && (
              <div>
                <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground pb-2">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {monthCells.map((ymd) => {
                    const inMonth = Number(ymd.slice(5, 7)) === selMonth;
                    const isSelected = ymd === selectedDate;
                    const isToday =
                      ymd === getDateStringInTimezone(new Date(), timezone);
                    const dayEvs = eventsByDate.get(ymd) ?? [];

                    return (
                      <button
                        key={ymd}
                        type="button"
                        onClick={() => setSelectedDate(ymd)}
                        className={`min-h-[78px] rounded-lg border p-1.5 text-left transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/10"
                            : "border-border/50 hover:border-primary/40"
                        } ${!inMonth ? "opacity-40" : ""}`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-medium ${
                              isToday
                                ? "flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
                                : ""
                            }`}
                          >
                            {Number(ymd.slice(8, 10))}
                          </span>
                          {dayEvs.length > 0 && (
                            <span className="text-[10px] text-muted-foreground">
                              {dayEvs.length}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 space-y-1">
                          {dayEvs.slice(0, 2).map((ev) => (
                            <div
                              key={ev.id}
                              className="truncate rounded px-1 py-0.5 text-[10px] font-medium text-white"
                              style={{ backgroundColor: ev.color || "#7c3aed" }}
                            >
                              {ev.title}
                            </div>
                          ))}
                          {dayEvs.length > 2 && (
                            <div className="text-[10px] text-muted-foreground">
                              +{dayEvs.length - 2} more
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {viewMode === "week" && (
              <div className="grid gap-3 sm:grid-cols-7">
                {weekDays.map((ymd) => {
                  const dayEvs = eventsByDate.get(ymd) ?? [];
                  const isSelected = ymd === selectedDate;
                  const weekday = new Intl.DateTimeFormat("en-US", {
                    weekday: "short",
                    day: "numeric",
                    timeZone: "UTC",
                  }).format(new Date(`${ymd}T12:00:00Z`));
                  return (
                    <div
                      key={ymd}
                      onClick={() => setSelectedDate(ymd)}
                      className={`min-h-[240px] cursor-pointer rounded-xl border p-2.5 transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "border-border/60"
                      }`}
                    >
                      <p className="text-xs font-semibold mb-2">{weekday}</p>
                      <div className="space-y-1.5">
                        {dayEvs.length === 0 ? (
                          <p className="text-[11px] text-muted-foreground">Free</p>
                        ) : (
                          dayEvs.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditEvent(ev);
                              }}
                              className="w-full rounded-lg p-1.5 text-left text-[11px] text-white"
                              style={{ backgroundColor: ev.color || "#7c3aed" }}
                            >
                              <div className="font-semibold truncate">{ev.title}</div>
                              <div className="opacity-85">
                                {formatTimeInTimezone(ev.start_time, timezone)}
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {viewMode === "day" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    Daily Schedule — {selectedDate}
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openNewEvent(selectedDate)}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add Block
                  </Button>
                </div>
                {selectedDayEvents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                    No events scheduled for {selectedDate}.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedDayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-border/70 bg-background/50 p-3.5"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="mt-1 h-8 w-1.5 rounded-full"
                            style={{ backgroundColor: ev.color || "#7c3aed" }}
                          />
                          <div>
                            <h4 className="font-semibold">{ev.title}</h4>
                            <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                              <Clock className="h-3.5 w-3.5" />
                              {formatTimeInTimezone(ev.start_time, timezone)} –{" "}
                              {formatTimeInTimezone(ev.end_time, timezone)}
                              {ev.location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {ev.location}
                                </span>
                              )}
                            </p>
                            {ev.description && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {ev.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditEvent(ev)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteTarget(ev)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: Selected Day + Task Scheduling + Upcoming */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  {selectedDate} Events
                </CardTitle>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => openNewEvent(selectedDate)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {selectedDayEvents.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No events on this date.
                </p>
              ) : (
                selectedDayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-border/60 p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{ev.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatTimeInTimezone(ev.start_time, timezone)} –{" "}
                        {formatTimeInTimezone(ev.end_time, timezone)}
                      </p>
                      {ev.reminder_minutes > 0 && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-primary">
                          <Bell className="h-3 w-3" />
                          Reminder {ev.reminder_minutes}m prior
                        </p>
                      )}
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => openEditEvent(ev)}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:text-destructive"
                        onClick={() => setDeleteTarget(ev)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Schedule Open Tasks</CardTitle>
              <CardDescription>
                One-click time-block any pending task onto {selectedDate}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-56 overflow-y-auto">
              {tasks.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No open tasks waiting to be scheduled.
                </p>
              ) : (
                tasks.slice(0, 8).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border/60 p-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{task.title}</p>
                      <Badge variant="outline" className="mt-1 text-[10px]">
                        {task.priority}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs shrink-0"
                      onClick={() => openNewEvent(selectedDate, task)}
                    >
                      <CalendarIcon className="mr-1 h-3 w-3" />
                      Schedule
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Upcoming</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-muted-foreground">No upcoming events.</p>
              ) : (
                upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center gap-2.5 text-xs"
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: ev.color || "#7c3aed" }}
                    />
                    <span className="truncate font-medium flex-1">{ev.title}</span>
                    <span className="text-muted-foreground shrink-0">
                      {formatDateTimeInTimezone(ev.start_time, timezone, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Create/Edit Event Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEvent ? "Edit Event" : "Create Event"}</DialogTitle>
            <DialogDescription>
              Times are saved accurately using your timezone ({timezone}).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ev-title">Event Title</Label>
              <Input
                id="ev-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep Work Block"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ev-start">Start ({timezone})</Label>
                <Input
                  id="ev-start"
                  type="datetime-local"
                  required
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-end">End ({timezone})</Label>
                <Input
                  id="ev-end"
                  type="datetime-local"
                  required
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Personal", "Work", "Study", "Health", "Planning", "Social"].map(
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
                <Label>Color</Label>
                <Select value={color} onValueChange={setColor}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EVENT_COLORS.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Reminder</Label>
                <Select value={reminderMinutes} onValueChange={setReminderMinutes}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">None</SelectItem>
                    <SelectItem value="10">10 min before</SelectItem>
                    <SelectItem value="15">15 min before</SelectItem>
                    <SelectItem value="30">30 min before</SelectItem>
                    <SelectItem value="60">1 hour before</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ev-loc">Location</Label>
                <Input
                  id="ev-loc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Optional location or link"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Link to Task</Label>
                <Select value={linkedTaskId} onValueChange={setLinkedTaskId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No linked task</SelectItem>
                    {tasks.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ev-desc">Notes</Label>
              <Textarea
                id="ev-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Agenda or preparation notes..."
              />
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
                {editingEvent ? "Save Changes" : "Schedule Event"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Event"
        description={`Delete "${deleteTarget?.title}" from your calendar?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}
