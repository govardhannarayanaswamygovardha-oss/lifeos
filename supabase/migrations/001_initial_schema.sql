-- LifeOS Initial Database Schema
-- Covers all core personal operating system entities with proper constraints,
-- indexes, and automatic timestamp management.

create extension if not exists "pgcrypto";

-- Shared trigger function to automatically update updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  avatar_url text,
  timezone text not null default 'Asia/Kolkata',
  currency text not null default 'INR',
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  notifications_enabled boolean not null default true,
  email_reminders boolean not null default true,
  budget_alerts boolean not null default true,
  daily_digest_time text not null default '08:00',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. TASKS
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'completed', 'cancelled')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  category text not null default 'General',
  due_date timestamptz,
  is_recurring boolean not null default false,
  recurrence_rule text check (recurrence_rule in ('daily', 'weekdays', 'weekly', 'monthly') or recurrence_rule is null),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
  completed_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. EVENTS
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  start_time timestamptz not null,
  end_time timestamptz not null,
  all_day boolean not null default false,
  location text default '',
  category text not null default 'Personal',
  color text not null default '#7c3aed',
  reminder_minutes integer not null default 15,
  task_id uuid references public.tasks(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint events_time_order check (end_time >= start_time)
);

-- 4. GOALS
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  category text not null default 'Personal',
  target_date date,
  status text not null default 'active' check (status in ('active', 'completed', 'paused', 'archived')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  color text not null default '#8b5cf6',
  is_ai_suggested boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 5. GOAL MILESTONES
create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  due_date date,
  completed_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. HABITS
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  category text not null default 'Health',
  frequency text not null default 'daily' check (frequency in ('daily', 'weekdays', 'weekly')),
  target_per_week integer not null default 7 check (target_per_week >= 1 and target_per_week <= 7),
  color text not null default '#8b5cf6',
  icon text not null default 'flame',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 7. HABIT LOGS
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  completed boolean not null default true,
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint habit_logs_unique_day unique (habit_id, log_date)
);

-- 8. TRANSACTIONS
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'INR',
  category text not null,
  description text not null,
  merchant text default '',
  transaction_date date not null default current_date,
  payment_method text not null default 'UPI',
  is_recurring boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 9. BUDGETS (Supports both monthly category budgets and savings goals)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'category_budget' check (kind in ('category_budget', 'savings_goal')),
  name text not null,
  category text not null,
  amount_limit numeric(12, 2) not null check (amount_limit > 0),
  current_saved numeric(12, 2) not null default 0 check (current_saved >= 0),
  month text not null, -- Format YYYY-MM for budgets, or 'savings' for savings goals
  target_date date,
  alert_threshold integer not null default 80 check (alert_threshold >= 1 and alert_threshold <= 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 10. NOTES
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null default '',
  content_html text default '',
  summary text,
  category text not null default 'General',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 11. CONVERSATIONS
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New Conversation',
  last_message_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 12. MESSAGES
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system', 'tool')),
  content text not null,
  tool_calls jsonb,
  pending_action jsonb,
  action_status text check (action_status in ('pending', 'confirmed', 'cancelled', 'executed') or action_status is null),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 13. REMINDERS
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text default '',
  remind_at timestamptz not null,
  source_type text not null default 'custom' check (source_type in ('custom', 'task', 'event', 'budget', 'habit')),
  source_id uuid,
  is_read boolean not null default false,
  is_dismissed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- INDEXES
create index if not exists idx_tasks_user_status_due on public.tasks(user_id, status, due_date);
create index if not exists idx_events_user_start on public.events(user_id, start_time);
create index if not exists idx_goals_user_status on public.goals(user_id, status);
create index if not exists idx_goal_milestones_goal on public.goal_milestones(goal_id, position);
create index if not exists idx_habits_user_active on public.habits(user_id, is_active);
create index if not exists idx_habit_logs_user_date on public.habit_logs(user_id, log_date);
create index if not exists idx_transactions_user_date on public.transactions(user_id, transaction_date desc);
create index if not exists idx_transactions_user_type_cat on public.transactions(user_id, type, category);
create index if not exists idx_budgets_user_month on public.budgets(user_id, month);
create index if not exists idx_notes_user_pinned_archived on public.notes(user_id, is_pinned desc, is_archived, updated_at desc);
create index if not exists idx_conversations_user_last_msg on public.conversations(user_id, last_message_at desc);
create index if not exists idx_messages_conversation_created on public.messages(conversation_id, created_at asc);
create index if not exists idx_reminders_user_unread on public.reminders(user_id, is_dismissed, is_read, remind_at);

-- UPDATED_AT TRIGGERS
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at before update on public.events for each row execute function public.set_updated_at();

drop trigger if exists trg_goals_updated_at on public.goals;
create trigger trg_goals_updated_at before update on public.goals for each row execute function public.set_updated_at();

drop trigger if exists trg_goal_milestones_updated_at on public.goal_milestones;
create trigger trg_goal_milestones_updated_at before update on public.goal_milestones for each row execute function public.set_updated_at();

drop trigger if exists trg_habits_updated_at on public.habits;
create trigger trg_habits_updated_at before update on public.habits for each row execute function public.set_updated_at();

drop trigger if exists trg_habit_logs_updated_at on public.habit_logs;
create trigger trg_habit_logs_updated_at before update on public.habit_logs for each row execute function public.set_updated_at();

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at before update on public.transactions for each row execute function public.set_updated_at();

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at before update on public.budgets for each row execute function public.set_updated_at();

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at before update on public.notes for each row execute function public.set_updated_at();

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at before update on public.conversations for each row execute function public.set_updated_at();

drop trigger if exists trg_messages_updated_at on public.messages;
create trigger trg_messages_updated_at before update on public.messages for each row execute function public.set_updated_at();

drop trigger if exists trg_reminders_updated_at on public.reminders;
create trigger trg_reminders_updated_at before update on public.reminders for each row execute function public.set_updated_at();

-- AUTO-CREATE PROFILE ON AUTH SIGNUP
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'User'), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
