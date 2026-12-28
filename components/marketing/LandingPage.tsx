"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Flame,
  Lock,
  Menu,
  Moon,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Wallet,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useTheme } from "@/components/layout/ThemeProvider";

const MODULES = [
  {
    icon: Bot,
    title: "AI Life Assistant",
    description:
      "Ask in plain English to plan your day, create tasks, suggest goals, or analyze spending—always with your approval before saving.",
  },
  {
    icon: CheckSquare,
    title: "Smart Task Manager",
    description:
      "Organize priorities, due dates, recurring routines, and Today / Upcoming / Overdue views in one calm workspace.",
  },
  {
    icon: CalendarDays,
    title: "Timezone-Aware Calendar",
    description:
      "Switch seamlessly between Month, Week, and Day views with reminders and one-click task time-blocking.",
  },
  {
    icon: Target,
    title: "Goals & Milestones",
    description:
      "Break big life ambitions into clear milestones with automatic progress tracking and AI-suggested next steps.",
  },
  {
    icon: Flame,
    title: "Habit Tracker & Streaks",
    description:
      "Check in daily, protect your streaks, and visualize 12 weeks of consistency on a clean calendar heatmap.",
  },
  {
    icon: Wallet,
    title: "Personal Finance (INR ₹)",
    description:
      "Track income, expenses, monthly category budgets, and savings goals with automatic budget alerts and AI insights.",
  },
  {
    icon: NotebookPen,
    title: "Rich Notes & Knowledge",
    description:
      "Write formatted notes with categories, tags, pinning, archiving, and one-click AI summarization.",
  },
  {
    icon: BarChart3,
    title: "Visual Analytics",
    description:
      "Understand your daily, weekly, and monthly productivity alongside habit consistency and cashflow trends.",
  },
];

const FAQS = [
  {
    q: "How does LifeOS keep my personal and financial data private?",
    a: "Every table in Supabase PostgreSQL is protected by Row Level Security (RLS), so you can only access your own records. Your OpenAI API key stays strictly on the server and is never sent to the browser.",
  },
  {
    q: "Can the AI assistant modify or delete my data without asking?",
    a: "No. Whenever the AI proposes a daily schedule, new goal, habit, or any deletion, LifeOS presents a confirmation card first so you can review every item and click Approve or Cancel. The AI also never executes financial transactions.",
  },
  {
    q: "Which currencies and timezones are supported?",
    a: "LifeOS uses INR (₹) and Asia/Kolkata by default, and lets you switch to USD, EUR, GBP, AED, SGD, JPY, and any major IANA timezone in Settings.",
  },
  {
    q: "How quickly can I get started?",
    a: "Create an account in seconds, or connect your Supabase and OpenAI keys in .env.local. You can also load sample data with one click inside the app to explore every chart and workflow immediately.",
  },
];

type PreviewTab = "dashboard" | "ai" | "tasks" | "finance";

export function LandingPage({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PreviewTab>("dashboard");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Ambient Background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[540px] w-[820px] -translate-x-1/2 rounded-full bg-violet-600/15 blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[400px] w-[540px] rounded-full bg-indigo-500/10 blur-[130px]" />
      </div>

      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-lg shadow-violet-600/30">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight">LifeOS</span>
              <span className="hidden sm:inline-block ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                AI Personal OS
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#preview" className="hover:text-foreground transition-colors">
              Interactive Preview
            </a>
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">
              How It Works
            </a>
            <a href="#faq" className="hover:text-foreground transition-colors">
              FAQ
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-300" />
              ) : (
                <Moon className="h-4 w-4 text-violet-600" />
              )}
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href={supabaseConfigured ? "/signup" : "/dashboard"}>
                {supabaseConfigured ? "Get Started" : "Open App"}
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="flex md:hidden items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-300" />
              ) : (
                <Moon className="h-4 w-4 text-violet-600" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="border-t border-border bg-card px-4 py-4 md:hidden space-y-3">
            <div className="flex flex-col space-y-2 text-sm">
              <a
                href="#preview"
                onClick={() => setMobileNavOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                Interactive Preview
              </a>
              <a
                href="#features"
                onClick={() => setMobileNavOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileNavOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                How It Works
              </a>
              <a
                href="#faq"
                onClick={() => setMobileNavOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                FAQ
              </a>
            </div>
            <div className="flex gap-2 pt-2">
              <Button asChild variant="outline" className="flex-1">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild className="flex-1">
                <Link href={supabaseConfigured ? "/signup" : "/dashboard"}>
                  Get Started
                </Link>
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 sm:pt-24 sm:pb-20">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="default" className="mb-4 px-3.5 py-1 text-xs">
            Your All-in-One AI Personal Operating System
          </Badge>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl leading-[1.08]">
            Organize your entire life in{" "}
            <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
              one calm, intelligent hub
            </span>
          </h1>
          <p className="mt-5 text-base text-muted-foreground sm:text-lg leading-relaxed">
            Stop juggling five disconnected apps. LifeOS brings together your tasks,
            calendar, goals, daily habits, personal finance (₹), notes, and an
            AI assistant that turns natural language into an actionable plan.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Button asChild size="lg" className="lifeos-glow">
              <Link href={supabaseConfigured ? "/signup" : "/dashboard"}>
                {supabaseConfigured ? "Create Free Account" : "Launch Workspace"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#preview">Explore Interactive Preview</a>
            </Button>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Private & Row-Level Secured
            </span>
            <span className="flex items-center gap-1.5">
              <Bot className="h-4 w-4 text-primary" />
              Human-Confirmed AI Actions
            </span>
            <span className="flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-amber-400" />
              INR (₹) & Multi-Currency Ready
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Product Preview */}
      <section id="preview" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-2xl border border-border/80 bg-card/80 p-3 sm:p-5 shadow-2xl backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3.5 mb-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 text-xs font-medium text-muted-foreground">
                Interactive Product Preview
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "dashboard", label: "Dashboard" },
                  { id: "ai", label: "AI Planner" },
                  { id: "tasks", label: "Tasks & Habits" },
                  { id: "finance", label: "Finance (₹)" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === tab.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === "dashboard" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Productivity Score", value: "86%", sub: "Up 12% this week" },
                  { label: "Today's Tasks", value: "4 / 6", sub: "2 remaining" },
                  { label: "Best Habit Streak", value: "18 days", sub: "Morning Reading" },
                  { label: "Monthly Expenses", value: "₹26,199", sub: "Within ₹35,000 budget" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-border/70 bg-background/60 p-4"
                  >
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="mt-1 text-2xl font-bold">{stat.value}</p>
                    <p className="mt-0.5 text-[11px] text-primary">{stat.sub}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-2.5">
                  <p className="text-sm font-semibold">Today&apos;s Focus</p>
                  {[
                    { title: "Review TypeScript system architecture", done: true },
                    { title: "Complete quarterly project milestone", done: false },
                    { title: "Evening 5km run & mobility", done: false },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center gap-2.5 rounded-lg border border-border/50 px-3 py-2 text-xs"
                    >
                      <CheckCircle2
                        className={`h-4 w-4 ${
                          item.done ? "text-emerald-400" : "text-muted-foreground"
                        }`}
                      />
                      <span className={item.done ? "line-through text-muted-foreground" : ""}>
                        {item.title}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                    <Sparkles className="h-4 w-4" />
                    AI Daily Insight
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Your highest focus window is 9:00 AM – 12:00 PM. Knock out your
                    architecture review before lunch, and reserve 6:00 PM for your
                    5km run to protect your 18-day streak.
                  </p>
                  <div className="pt-2">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span>Daily Goal Momentum</span>
                      <span className="font-semibold">86%</span>
                    </div>
                    <Progress value={86} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "ai" && (
            <div className="space-y-3 rounded-xl border border-border/70 bg-background/60 p-4">
              <div className="flex justify-end">
                <div className="rounded-2xl bg-primary px-4 py-2.5 text-xs text-primary-foreground max-w-md">
                  Plan my day. I need to study programming, complete my project and exercise.
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="space-y-2.5 rounded-2xl border border-border/70 bg-card p-4 text-xs max-w-xl">
                  <p className="font-medium">
                    Here is a balanced schedule tailored to your open tasks:
                  </p>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• 09:00 – 10:30: Study Programming (Deep Focus)</li>
                    <li>• 11:00 – 13:00: Complete Project Sprint</li>
                    <li>• 18:00 – 19:00: Exercise & Cardio</li>
                  </ul>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge variant="warning">Awaiting Confirmation</Badge>
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Approve & Save to Calendar
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "tasks" && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-2">
                <p className="text-sm font-semibold">Priority Task Queue</p>
                {[
                  { t: "Ship v1 API validation", p: "urgent", c: "Engineering" },
                  { t: "Prepare weekly review notes", p: "high", c: "Planning" },
                  { t: "Order groceries & pantry staples", p: "medium", c: "Personal" },
                ].map((x) => (
                  <div
                    key={x.t}
                    className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium">{x.t}</span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline">{x.c}</Badge>
                      <Badge variant={x.p === "urgent" ? "destructive" : "default"}>
                        {x.p}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-3">
                <p className="text-sm font-semibold">Daily Habit Streaks</p>
                {[
                  { h: "Morning Deep Reading", s: "18d streak", pct: 90 },
                  { h: "8,000 Steps / Workout", s: "11d streak", pct: 80 },
                  { h: "Zero Impulse Spending", s: "14d streak", pct: 93 },
                ].map((item) => (
                  <div key={item.h} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{item.h}</span>
                      <span className="text-orange-400">{item.s}</span>
                    </div>
                    <Progress value={item.pct} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "finance" && (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-border/70 bg-background/60 p-4">
                <p className="text-xs text-muted-foreground">Monthly Income</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">₹95,000</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Salary & Freelance</p>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/60 p-4">
                <p className="text-xs text-muted-foreground">Monthly Expenses</p>
                <p className="mt-1 text-2xl font-bold text-rose-400">₹26,199</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Groceries, Rent, Dining</p>
              </div>
              <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Emergency Fund Goal</span>
                  <span className="font-semibold">60%</span>
                </div>
                <p className="text-lg font-bold">₹1,80,000 / ₹3,00,000</p>
                <Progress value={60} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Feature Modules Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center mb-12">
          <Badge variant="outline" className="mb-3">
            Everything Included
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Eight integrated modules, zero clutter
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Designed to feel effortless from day one—whether you are managing
            deadlines, fitness streaks, or monthly budgets.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Card
                key={mod.title}
                className="group hover:border-primary/40 hover:-translate-y-0.5"
              >
                <CardContent className="p-5">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold">{mod.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {mod.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-border/80 bg-card/70 p-6 sm:p-10">
          <div className="mx-auto max-w-2xl text-center mb-10">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              How LifeOS simplifies your day
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Start in minutes with clean workflows and full control over your data.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Set up your private space",
                body: "Sign up with Supabase Auth, pick your timezone and currency (INR ₹ default), and optionally load sample data in one click.",
              },
              {
                step: "02",
                title: "Plan naturally with AI",
                body: "Tell the AI assistant what you need to get done today. Review the proposed time blocks and confirm before saving.",
              },
              {
                step: "03",
                title: "Track & improve effortlessly",
                body: "Check off habits, monitor budget thresholds, summarize notes, and watch your productivity score climb.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-border/70 bg-background/50 p-5 space-y-2"
              >
                <span className="text-xs font-bold text-primary">
                  STEP {item.step}
                </span>
                <h3 className="font-semibold text-base">{item.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between p-4 text-left"
                >
                  <span className="text-sm font-semibold pr-4">{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <CardContent className="pt-0 pb-4 text-xs leading-relaxed text-muted-foreground">
                    {faq.a}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Final CTA + Footer */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="rounded-2xl border border-primary/35 bg-gradient-to-br from-violet-600/20 via-purple-600/10 to-background p-8 text-center sm:p-12">
          <Lock className="mx-auto mb-3 h-7 w-7 text-primary" />
          <h2 className="text-2xl font-bold sm:text-3xl">
            Ready to take control of your daily operating system?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
            Open your LifeOS workspace now and bring clarity to your tasks, calendar,
            habits, goals, and finances.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="lifeos-glow">
              <Link href={supabaseConfigured ? "/signup" : "/dashboard"}>
                Get Started Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/70 py-8 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <span>LifeOS — AI Personal Life Manager</span>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/assistant" className="hover:text-foreground">
              AI Assistant
            </Link>
            <Link href="/settings" className="hover:text-foreground">
              Settings
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
