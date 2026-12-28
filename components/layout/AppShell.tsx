"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { SetupBanner } from "@/components/common/SetupBanner";
import type { Profile } from "@/types/database";

interface AppShellProps {
  children: React.ReactNode;
  profile: Profile | null;
  userEmail: string | null;
  supabaseConfigured: boolean;
  openaiConfigured: boolean;
}

export function AppShell({
  children,
  profile,
  userEmail,
  supabaseConfigured,
  openaiConfigured,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("lifeos-sidebar-collapsed");
    if (saved === "true") setCollapsed(true);
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem("lifeos-sidebar-collapsed", String(next));
      return next;
    });
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          profile={profile}
          userEmail={userEmail}
          supabaseConfigured={supabaseConfigured}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <SetupBanner
              supabaseConfigured={supabaseConfigured}
              openaiConfigured={openaiConfigured}
            />
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
