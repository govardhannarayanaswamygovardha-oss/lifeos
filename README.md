# LifeOS — AI Personal Life Manager

LifeOS is a full-stack, AI-powered personal life operating system built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Recharts**, **Supabase (PostgreSQL + Auth + RLS)**, and the **OpenAI API**.

## Features

- **Main Dashboard**: Live timezone-aware greeting and clock, KPI cards (total/completed tasks, active goals, monthly expenses in INR ₹ by default, habit streak, productivity score), weekly Recharts productivity chart, AI daily insights, today's tasks, upcoming events, and recent activity.
- **AI Personal Assistant**: Context-aware conversational chat powered by OpenAI tool calling, chat history, suggested prompts, Markdown responses, server-side Zod validation, rate limiting, and explicit confirmation cards before saving schedules or performing deletions.
- **Task Management**: Full CRUD, priorities, due dates, categories, search, filters, sorting, recurring task auto-scheduling, progress tracking, and All/Today/Upcoming/Completed/Overdue views.
- **Calendar Management**: Monthly, weekly, and daily schedule views with timezone handling, event reminders, and one-click task time-blocking.
- **Goals & Milestones**: Personal goals with target dates, auto-computed milestone progress bars, and AI goal recommendations.
- **Habit Tracker**: Daily check-ins, current & longest streaks, 7-day strip, 12-week consistency heatmap, and AI habit coaching.
- **Personal Finance (Default INR ₹)**: Income & expense tracking, category budgets with threshold alerts, savings goals, cashflow & category charts, configurable currency, and read-only AI spending analysis.
- **Notes & Knowledge Base**: Rich text editor, categories, tags, pinning, archiving, and AI note summarization.
- **Analytics**: Interactive Recharts visualizations across daily/weekly/monthly productivity, tasks, goals, habits, income, expenses, and savings.
- **Authentication & Settings**: Supabase Auth (signup, login, logout, forgot/reset password), profile photo upload, dark/light/system themes, notification preferences, currency/timezone settings, and explicit demo data loader.

## Architecture

```text
lifeos/
├── app/                   # Next.js App Router pages & server API routes
├── components/            # Modular UI & feature components
├── hooks/                 # Custom React hooks
├── lib/                   # Supabase clients, OpenAI tools, Zod validators, rate limiter, date/currency utils
├── services/              # Business logic layer decoupled from UI
├── types/                 # TypeScript interfaces
├── public/                # Static assets
└── supabase/migrations/   # PostgreSQL schema & RLS security policies
```

## Setup Instructions

### 1. Install Dependencies

```bash
cd lifeos
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_MODEL=gpt-4o-mini

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Security Note:** `OPENAI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are strictly server-side and never exposed to client bundles.

### 3. Run Database Migrations in Supabase

In your Supabase Dashboard **SQL Editor**, run the migration files in order:

1. `supabase/migrations/001_initial_schema.sql` — Creates all 13 tables (`profiles`, `tasks`, `events`, `goals`, `goal_milestones`, `habits`, `habit_logs`, `transactions`, `budgets`, `notes`, `conversations`, `messages`, `reminders`), indexes, `updated_at` triggers, and automatic profile creation on signup.
2. `supabase/migrations/002_rls_policies.sql` — Enables Row Level Security (RLS) on every table, enforces `auth.uid() = user_id` ownership policies, and sets up the `avatars` storage bucket.

In **Authentication → URL Configuration**, add your site URL and redirect URL:
- `http://localhost:3000/auth/callback` (development)
- `https://your-domain.vercel.app/auth/callback` (production)

### 4. Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000`. Once signed in, you can optionally click **Load Demo Data** on the Dashboard or in **Settings → Account & Data** to populate sample data.

## Verification

```bash
npm run typecheck
npm run build
```

## Deployment on Vercel

1. Push the `lifeos` directory to GitHub (or import via Vercel CLI).
2. Set the project **Root Directory** to `lifeos` (if in a monorepo/subfolder).
3. Add all environment variables from `.env.example` in Vercel **Project Settings → Environment Variables**.
4. Update `NEXT_PUBLIC_APP_URL` and Supabase Auth redirect URLs to your Vercel deployment URL.
5. Deploy!
