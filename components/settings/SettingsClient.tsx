"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Camera,
  Database,
  Globe,
  KeyRound,
  Loader2,
  Palette,
  Save,
  Shield,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useTheme } from "@/components/layout/ThemeProvider";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { COMMON_TIMEZONES } from "@/lib/date";
import { createClient } from "@/lib/supabase/client";
import { getInitials } from "@/lib/utils";
import type { Profile, ThemePreference } from "@/types/database";

export function SettingsClient({
  initialProfile,
  userEmail,
  userId,
  supabaseConfigured,
  openaiConfigured,
}: {
  initialProfile: Profile | null;
  userEmail: string | null;
  userId: string | null;
  supabaseConfigured: boolean;
  openaiConfigured: boolean;
}) {
  const router = useRouter();
  const { setTheme } = useTheme();

  const [fullName, setFullName] = useState(initialProfile?.full_name || "");
  const [avatarUrl, setAvatarUrl] = useState(initialProfile?.avatar_url || "");
  const [timezone, setTimezone] = useState(
    initialProfile?.timezone || "Asia/Kolkata"
  );
  const [currency, setCurrency] = useState(initialProfile?.currency || "INR");
  const [themePref, setThemePref] = useState<ThemePreference>(
    initialProfile?.theme || "dark"
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    initialProfile?.notifications_enabled ?? true
  );
  const [emailReminders, setEmailReminders] = useState(
    initialProfile?.email_reminders ?? true
  );
  const [budgetAlerts, setBudgetAlerts] = useState(
    initialProfile?.budget_alerts ?? true
  );
  const [dailyDigestTime, setDailyDigestTime] = useState(
    initialProfile?.daily_digest_time || "08:00"
  );

  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const saveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!supabaseConfigured) {
      setTheme(themePref);
      toast.info("Theme updated locally. Configure Supabase to persist settings.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim() || "LifeOS User",
          avatar_url: avatarUrl.trim() || null,
          timezone,
          currency,
          theme: themePref,
          notifications_enabled: notificationsEnabled,
          email_reminders: emailReminders,
          budget_alerts: budgetAlerts,
          daily_digest_time: dailyDigestTime,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to save settings");
      }
      setTheme(themePref);
      toast.success("Settings saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !supabaseConfigured || !userId) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be smaller than 2 MB");
      return;
    }

    setUploadingPhoto(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${userId}/avatar-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadErr) throw uploadErr;

      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
      setAvatarUrl(data.publicUrl);
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar_url: data.publicUrl }),
      });
      toast.success("Profile photo updated");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Photo upload failed. Ensure the 'avatars' bucket exists."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setUpdatingPassword(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;
      setNewPassword("");
      toast.success("Password updated successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Password update failed");
    } finally {
      setUpdatingPassword(false);
    }
  };

  const loadDemoData = async () => {
    setSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      if (!res.ok) throw new Error("Failed to load demo data");
      toast.success("Realistic demo workspace loaded!");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load demo data");
    } finally {
      setSeeding(false);
    }
  };

  const clearWorkspaceData = async () => {
    setClearing(true);
    try {
      const res = await fetch("/api/seed", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to clear data");
      toast.success("Workspace data cleared");
      setClearConfirmOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Clear failed");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings & Preferences</h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, appearance, notifications, currency, timezone, and data.
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="profile" className="gap-1.5">
            <UserIcon className="h-3.5 w-3.5" /> Profile
          </TabsTrigger>
          <TabsTrigger value="preferences" className="gap-1.5">
            <Globe className="h-3.5 w-3.5" /> Currency & Timezone
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5">
            <Bell className="h-3.5 w-3.5" /> Notifications
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5">
            <Shield className="h-3.5 w-3.5" /> Account & Data
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Personal Profile</CardTitle>
              <CardDescription>
                Customize your display name and profile avatar.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} className="space-y-5 max-w-xl">
                <div className="flex flex-wrap items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={avatarUrl || undefined} alt={fullName} />
                    <AvatarFallback className="text-base">
                      {getInitials(fullName, userEmail)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-2">
                    <Label htmlFor="avatar-upload" className="cursor-pointer">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent">
                        {uploadingPhoto ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Camera className="h-3.5 w-3.5" />
                        )}
                        Upload Photo
                      </span>
                      <input
                        id="avatar-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoUpload}
                        disabled={!supabaseConfigured || uploadingPhoto}
                      />
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      PNG, JPG, or WebP up to 2 MB.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-name">Full Name</Label>
                  <Input
                    id="set-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-email">Email Address</Label>
                  <Input id="set-email" value={userEmail || ""} disabled />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-avatar-url">Or Avatar Image URL</Label>
                  <Input
                    id="set-avatar-url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-1.5 h-4 w-4" />
                  )}
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Theme, Currency & Timezone
              </CardTitle>
              <CardDescription>
                INR (₹) is enabled by default and can be switched anytime.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveProfile} className="space-y-5 max-w-xl">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-primary" />
                    Color Theme
                  </Label>
                  <Select
                    value={themePref}
                    onValueChange={(v) => {
                      const next = v as ThemePreference;
                      setThemePref(next);
                      setTheme(next);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dark">Dark Navy & Purple</SelectItem>
                      <SelectItem value="light">Light Mode</SelectItem>
                      <SelectItem value="system">System Default</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Default Currency</Label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SUPPORTED_CURRENCIES.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.symbol} — {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COMMON_TIMEZONES.map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {tz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-1.5 h-4 w-4" />
                  )}
                  Save Preferences
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notification Settings</CardTitle>
              <CardDescription>
                Control reminders, budget alerts, and daily briefings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="flex items-center justify-between rounded-xl border border-border/70 p-3.5">
                <div>
                  <p className="text-sm font-medium">In-App Notifications</p>
                  <p className="text-xs text-muted-foreground">
                    Show event, task, and habit reminders in the notification bell
                  </p>
                </div>
                <Switch
                  checked={notificationsEnabled}
                  onCheckedChange={setNotificationsEnabled}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/70 p-3.5">
                <div>
                  <p className="text-sm font-medium">Budget Threshold Alerts</p>
                  <p className="text-xs text-muted-foreground">
                    Trigger alerts when category spending crosses your budget threshold
                  </p>
                </div>
                <Switch
                  checked={budgetAlerts}
                  onCheckedChange={setBudgetAlerts}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/70 p-3.5">
                <div>
                  <p className="text-sm font-medium">Daily Digest Preference</p>
                  <p className="text-xs text-muted-foreground">
                    Preferred morning summary time
                  </p>
                </div>
                <Input
                  type="time"
                  value={dailyDigestTime}
                  onChange={(e) => setDailyDigestTime(e.target.value)}
                  className="w-32"
                />
              </div>

              <Button onClick={() => saveProfile()} disabled={saving}>
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Save Notification Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Integrations Status</CardTitle>
              <CardDescription>
                Live server connectivity check
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Badge variant={supabaseConfigured ? "success" : "warning"}>
                Supabase Auth & DB:{" "}
                {supabaseConfigured ? "Connected" : "Not configured"}
              </Badge>
              <Badge variant={openaiConfigured ? "success" : "warning"}>
                OpenAI API: {openaiConfigured ? "Connected" : "Not configured"}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRound className="h-4 w-4 text-primary" />
                Change Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handlePasswordChange}
                className="flex flex-wrap items-end gap-3 max-w-md"
              >
                <div className="flex-1 space-y-1.5 min-w-[200px]">
                  <Label htmlFor="new-pw">New Password</Label>
                  <Input
                    id="new-pw"
                    type="password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    disabled={!supabaseConfigured}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={updatingPassword || !supabaseConfigured}
                >
                  {updatingPassword && (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  )}
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="h-4 w-4 text-primary" />
                Demo & Workspace Data
              </CardTitle>
              <CardDescription>
                Explicitly populate realistic sample tasks, events, goals, habits,
                transactions (INR), and notes—or wipe your workspace clean.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={loadDemoData}
                disabled={seeding || !supabaseConfigured}
              >
                {seeding ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Database className="mr-1.5 h-4 w-4 text-primary" />
                )}
                Load Realistic Demo Data
              </Button>
              <Button
                variant="destructive"
                onClick={() => setClearConfirmOpen(true)}
                disabled={!supabaseConfigured}
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                Clear All Workspace Data
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear All Workspace Data"
        description="This permanently deletes all tasks, events, goals, habits, transactions, budgets, notes, and AI conversations in your account."
        confirmLabel="Yes, Clear Everything"
        destructive
        loading={clearing}
        onConfirm={clearWorkspaceData}
      />
    </div>
  );
}
