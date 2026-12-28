export type ThemePreference = "dark" | "light" | "system";

export type TaskStatus = "todo" | "in_progress" | "completed" | "cancelled";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type RecurrenceRule = "daily" | "weekdays" | "weekly" | "monthly";

export type GoalStatus = "active" | "completed" | "paused" | "archived";
export type HabitFrequency = "daily" | "weekdays" | "weekly";
export type TransactionType = "income" | "expense";
export type BudgetKind = "category_budget" | "savings_goal";
export type MessageRole = "user" | "assistant" | "system" | "tool";
export type ActionStatus = "pending" | "confirmed" | "cancelled" | "executed";
export type ReminderSourceType = "custom" | "task" | "event" | "budget" | "habit";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  avatar_url: string | null;
  timezone: string;
  currency: string;
  theme: ThemePreference;
  notifications_enabled: boolean;
  email_reminders: boolean;
  budget_alerts: boolean;
  daily_digest_time: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  due_date: string | null;
  is_recurring: boolean;
  recurrence_rule: RecurrenceRule | null;
  estimated_minutes: number | null;
  completed_at: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  all_day: boolean;
  location: string;
  category: string;
  color: string;
  reminder_minutes: number;
  task_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface GoalMilestone {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  is_completed: boolean;
  due_date: string | null;
  completed_at: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  target_date: string | null;
  status: GoalStatus;
  progress: number;
  color: string;
  is_ai_suggested: boolean;
  created_at: string;
  updated_at: string;
  milestones?: GoalMilestone[];
}

export interface Habit {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  frequency: HabitFrequency;
  target_per_week: number;
  color: string;
  icon: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  user_id: string;
  log_date: string;
  completed: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface HabitWithStats extends Habit {
  logs: HabitLog[];
  currentStreak: number;
  longestStreak: number;
  completionRate: number;
  weeklyCount: number;
  completedToday: boolean;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  category: string;
  description: string;
  merchant: string;
  transaction_date: string;
  payment_method: string;
  is_recurring: boolean;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  kind: BudgetKind;
  name: string;
  category: string;
  amount_limit: number;
  current_saved: number;
  month: string;
  target_date: string | null;
  alert_threshold: number;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  content_html: string;
  summary: string | null;
  category: string;
  tags: string[];
  is_pinned: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export interface PendingAIAction {
  id: string;
  toolName: string;
  summary: string;
  destructive?: boolean;
  items: Array<{
    type: "task" | "event" | "goal" | "habit" | "note" | "delete_task" | "delete_event";
    title: string;
    details?: string;
    payload: Record<string, unknown>;
  }>;
}

export interface Message {
  id: string;
  conversation_id: string;
  user_id: string;
  role: MessageRole;
  content: string;
  tool_calls: Record<string, unknown>[] | null;
  pending_action: PendingAIAction | null;
  action_status: ActionStatus | null;
  created_at: string;
  updated_at: string;
}

export interface Reminder {
  id: string;
  user_id: string;
  title: string;
  message: string;
  remind_at: string;
  source_type: ReminderSourceType;
  source_id: string | null;
  is_read: boolean;
  is_dismissed: boolean;
  created_at: string;
  updated_at: string;
}

export interface DashboardSummary {
  profile: Profile | null;
  metrics: {
    totalTasks: number;
    completedTasks: number;
    activeGoals: number;
    monthlyExpenses: number;
    monthlyIncome: number;
    habitStreak: number;
    productivityScore: number;
  };
  todayTasks: Task[];
  upcomingEvents: CalendarEvent[];
  recentActivities: Array<{
    id: string;
    type: "task" | "event" | "habit" | "transaction" | "note" | "goal";
    title: string;
    subtitle: string;
    timestamp: string;
  }>;
  weeklyProductivity: Array<{
    day: string;
    date: string;
    tasksCompleted: number;
    habitsCompleted: number;
    score: number;
  }>;
  currency: string;
  timezone: string;
}
