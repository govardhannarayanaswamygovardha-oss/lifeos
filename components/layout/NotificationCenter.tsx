"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, Check, CheckCheck, Clock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { formatDateTimeInTimezone } from "@/lib/date";
import type { Reminder } from "@/types/database";

export function NotificationCenter({
  timezone = "Asia/Kolkata",
  supabaseConfigured = true,
}: {
  timezone?: string;
  supabaseConfigured?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);

  const fetchReminders = useCallback(async () => {
    if (!supabaseConfigured) return;
    setLoading(true);
    try {
      const res = await fetch("/api/reminders");
      if (!res.ok) return;
      const data = await res.json();
      setReminders(data.reminders ?? []);
    } catch {
      // ignore background fetch errors
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  const unreadCount = reminders.filter((r) => !r.is_read && !r.is_dismissed).length;

  const markRead = async (id: string) => {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, is_read: true } : r)));
    await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_read: true }),
    });
  };

  const dismissReminder = async (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_dismissed: true }),
    });
  };

  const markAllRead = async () => {
    const unread = reminders.filter((r) => !r.is_read);
    setReminders((prev) => prev.map((r) => ({ ...r, is_read: true })));
    await Promise.all(
      unread.map((r) =>
        fetch(`/api/reminders/${r.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_read: true }),
        })
      )
    );
  };

  const createQuickReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAdding(true);
    try {
      const remindAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          message: "Quick reminder set for 1 hour from now",
          remind_at: remindAt,
          source_type: "custom",
        }),
      });
      if (!res.ok) throw new Error("Failed to create reminder");
      const data = await res.json();
      setReminders((prev) => [data.reminder, ...prev]);
      setNewTitle("");
      toast.success("Reminder added");
    } catch {
      toast.error("Could not add reminder");
    } finally {
      setAdding(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label="Notifications and reminders"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 sm:w-96 p-0" align="end">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold">Reminders & Alerts</h4>
            {unreadCount > 0 && <Badge variant="default">{unreadCount} new</Badge>}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={markAllRead}
            >
              <CheckCheck className="mr-1 h-3.5 w-3.5" />
              Mark all read
            </Button>
          )}
        </div>

        <form onSubmit={createQuickReminder} className="flex gap-2 border-b border-border p-3">
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Quick reminder (+1h)..."
            className="h-8 text-xs"
          />
          <Button type="submit" size="sm" className="h-8 px-2.5" disabled={adding}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </form>

        <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
          {loading && reminders.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Loading reminders...
            </div>
          ) : reminders.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              All caught up! No active reminders.
            </div>
          ) : (
            reminders.map((item) => (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-2 p-3 transition-colors ${
                  item.is_read ? "opacity-75" : "bg-primary/5"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {!item.is_read && (
                      <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    )}
                    <p className="truncate text-xs font-medium">{item.title}</p>
                  </div>
                  {item.message && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                      {item.message}
                    </p>
                  )}
                  <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{formatDateTimeInTimezone(item.remind_at, timezone)}</span>
                    <Badge variant="outline" className="h-4 px-1.5 text-[9px] capitalize">
                      {item.source_type}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!item.is_read && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => markRead(item.id)}
                      title="Mark as read"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => dismissReminder(item.id)}
                    title="Dismiss"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
