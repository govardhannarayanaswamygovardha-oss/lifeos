"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bot,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Flame,
  LayoutDashboard,
  NotebookPen,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/assistant", label: "AI Assistant", icon: Bot, badge: "AI" },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/habits", label: "Habits", icon: Flame },
  { href: "/finance", label: "Finance", icon: Wallet },
  { href: "/notes", label: "Notes", icon: NotebookPen },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  const renderLinks = (isMobile: boolean) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => {
              if (isMobile) onCloseMobile();
            }}
            title={!isMobile && collapsed ? item.label : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
              active
                ? "bg-gradient-to-r from-violet-600/25 to-purple-500/10 text-foreground border border-primary/30 shadow-sm"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground border border-transparent",
              !isMobile && collapsed && "justify-center px-2"
            )}
          >
            <Icon
              className={cn(
                "h-4.5 w-4.5 shrink-0 transition-colors",
                active ? "text-primary" : "group-hover:text-foreground"
              )}
            />
            {(isMobile || !collapsed) && (
              <>
                <span className="flex-1 truncate">{item.label}</span>
                {"badge" in item && item.badge && (
                  <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-border/80 bg-card/60 backdrop-blur-xl transition-all duration-200 shrink-0",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-border/80 px-4",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-lg shadow-violet-600/30 shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div>
                <span className="text-base font-bold tracking-tight">LifeOS</span>
                <span className="block text-[10px] font-medium uppercase tracking-wider text-primary">
                  Personal OS
                </span>
              </div>
            )}
          </Link>
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {renderLinks(false)}

        <div className="border-t border-border/80 p-3">
          {collapsed ? (
            <Button
              variant="ghost"
              size="icon"
              className="w-full"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-3">
              <p className="text-xs font-semibold text-foreground">
                AI Command Center
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Plan your day, track habits & analyze spending.
              </p>
              <Button asChild size="sm" className="mt-2.5 w-full h-8 text-xs">
                <Link href="/assistant">Ask LifeOS AI</Link>
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 flex-col border-r border-border bg-card shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Link
                href="/dashboard"
                onClick={onCloseMobile}
                className="flex items-center gap-2.5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 text-white">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-base font-bold">LifeOS</span>
                  <span className="block text-[10px] font-medium uppercase tracking-wider text-primary">
                    Personal OS
                  </span>
                </div>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            {renderLinks(true)}
          </aside>
        </div>
      )}
    </>
  );
}
