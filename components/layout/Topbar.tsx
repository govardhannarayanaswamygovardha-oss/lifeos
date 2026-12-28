"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/layout/ThemeProvider";
import { NotificationCenter } from "@/components/layout/NotificationCenter";
import { createClient } from "@/lib/supabase/client";
import { getInitials } from "@/lib/utils";
import type { Profile } from "@/types/database";

interface TopbarProps {
  profile: Profile | null;
  userEmail: string | null;
  supabaseConfigured: boolean;
  onOpenMobileMenu: () => void;
}

export function Topbar({
  profile,
  userEmail,
  supabaseConfigured,
  onOpenMobileMenu,
}: TopbarProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = async () => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(next);
    if (supabaseConfigured && profile) {
      fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      }).catch(() => {});
    }
  };

  const handleLogout = async () => {
    if (!supabaseConfigured) {
      router.push("/login");
      return;
    }
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/80 bg-background/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="hidden sm:flex items-center gap-2">
          <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
            <Link href="/tasks?new=1">
              <Plus className="h-3.5 w-3.5 text-primary" />
              Quick Task
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
            <Link href="/assistant">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Plan Day with AI
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
        >
          {resolvedTheme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-300" />
          ) : (
            <Moon className="h-4 w-4 text-violet-600" />
          )}
        </Button>

        <NotificationCenter
          timezone={profile?.timezone || "Asia/Kolkata"}
          supabaseConfigured={supabaseConfigured}
        />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="flex h-9 items-center gap-2 rounded-full pl-1.5 pr-2.5"
            >
              <Avatar className="h-7 w-7">
                <AvatarImage
                  src={profile?.avatar_url || undefined}
                  alt={profile?.full_name || "User"}
                />
                <AvatarFallback>
                  {getInitials(profile?.full_name, userEmail)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-[120px] truncate text-xs font-medium md:inline-block">
                {profile?.full_name || userEmail?.split("@")[0] || "Account"}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">
                  {profile?.full_name || "LifeOS Member"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {userEmail || "Not signed in"}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <UserIcon className="h-4 w-4" />
                Profile & Preferences
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings?tab=notifications">
                <Settings className="h-4 w-4" />
                Account Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
