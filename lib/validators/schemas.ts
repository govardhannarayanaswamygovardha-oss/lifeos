import { z } from "zod";

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(200),
  description: z.string().max(4000).optional().default(""),
  status: z.enum(["todo", "in_progress", "completed", "cancelled"]).default("todo"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  category: z.string().trim().min(1).max(60).default("General"),
  due_date: z.string().datetime({ offset: true }).nullable().optional(),
  is_recurring: z.boolean().optional().default(false),
  recurrence_rule: z
    .enum(["daily", "weekdays", "weekly", "monthly"])
    .nullable()
    .optional(),
  estimated_minutes: z.number().int().min(1).max(1440).nullable().optional(),
});

export const taskUpdateSchema = taskCreateSchema.partial();

export const eventCreateSchema = z
  .object({
    title: z.string().trim().min(1, "Event title is required").max(200),
    description: z.string().max(4000).optional().default(""),
    start_time: z.string().datetime({ offset: true }),
    end_time: z.string().datetime({ offset: true }),
    all_day: z.boolean().optional().default(false),
    location: z.string().max(240).optional().default(""),
    category: z.string().trim().min(1).max(60).default("Personal"),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "Invalid color hex")
      .optional()
      .default("#7c3aed"),
    reminder_minutes: z.number().int().min(0).max(10080).optional().default(15),
    task_id: z.string().uuid().nullable().optional(),
  })
  .refine(
    (data) => new Date(data.end_time).getTime() >= new Date(data.start_time).getTime(),
    {
      message: "End time must be after or equal to start time",
      path: ["end_time"],
    }
  );

export const eventUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(4000).optional(),
  start_time: z.string().datetime({ offset: true }).optional(),
  end_time: z.string().datetime({ offset: true }).optional(),
  all_day: z.boolean().optional(),
  location: z.string().max(240).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  reminder_minutes: z.number().int().min(0).max(10080).optional(),
  task_id: z.string().uuid().nullable().optional(),
});

export const goalCreateSchema = z.object({
  title: z.string().trim().min(1, "Goal title is required").max(200),
  description: z.string().max(4000).optional().default(""),
  category: z.string().trim().min(1).max(60).default("Personal"),
  target_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  status: z.enum(["active", "completed", "paused", "archived"]).default("active"),
  progress: z.number().int().min(0).max(100).optional().default(0),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .default("#8b5cf6"),
  is_ai_suggested: z.boolean().optional().default(false),
  milestones: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
      })
    )
    .optional(),
});

export const goalUpdateSchema = goalCreateSchema.omit({ milestones: true }).partial();

export const milestoneCreateSchema = z.object({
  title: z.string().trim().min(1, "Milestone title is required").max(200),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  is_completed: z.boolean().optional().default(false),
});

export const milestoneUpdateSchema = milestoneCreateSchema.partial();

export const habitCreateSchema = z.object({
  title: z.string().trim().min(1, "Habit title is required").max(160),
  description: z.string().max(1000).optional().default(""),
  category: z.string().trim().min(1).max(60).default("Health"),
  frequency: z.enum(["daily", "weekdays", "weekly"]).default("daily"),
  target_per_week: z.number().int().min(1).max(7).default(7),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .default("#8b5cf6"),
  icon: z.string().trim().min(1).max(40).optional().default("flame"),
  is_active: z.boolean().optional().default(true),
});

export const habitUpdateSchema = habitCreateSchema.partial();

export const habitLogToggleSchema = z.object({
  log_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  completed: z.boolean().default(true),
  notes: z.string().max(500).optional().default(""),
});

export const transactionCreateSchema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.number().positive("Amount must be greater than zero").max(1_000_000_000),
  currency: z.string().trim().min(3).max(5).default("INR"),
  category: z.string().trim().min(1, "Category is required").max(60),
  description: z.string().trim().min(1, "Description is required").max(240),
  merchant: z.string().max(120).optional().default(""),
  transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  payment_method: z.string().trim().min(1).max(60).default("UPI"),
  is_recurring: z.boolean().optional().default(false),
});

export const transactionUpdateSchema = transactionCreateSchema.partial();

export const budgetCreateSchema = z.object({
  kind: z.enum(["category_budget", "savings_goal"]).default("category_budget"),
  name: z.string().trim().min(1, "Name is required").max(160),
  category: z.string().trim().min(1, "Category is required").max(60),
  amount_limit: z.number().positive("Target/limit must be greater than zero").max(1_000_000_000),
  current_saved: z.number().min(0).max(1_000_000_000).optional().default(0),
  month: z.string().trim().min(4).max(20),
  target_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  alert_threshold: z.number().int().min(1).max(100).optional().default(80),
});

export const budgetUpdateSchema = budgetCreateSchema.partial();

export const noteCreateSchema = z.object({
  title: z.string().trim().min(1, "Note title is required").max(200),
  content: z.string().max(100_000).optional().default(""),
  content_html: z.string().max(150_000).optional().default(""),
  category: z.string().trim().min(1).max(60).default("General"),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  is_pinned: z.boolean().optional().default(false),
  is_archived: z.boolean().optional().default(false),
});

export const noteUpdateSchema = noteCreateSchema.partial().extend({
  summary: z.string().max(5000).nullable().optional(),
});

export const reminderCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  message: z.string().max(1000).optional().default(""),
  remind_at: z.string().datetime({ offset: true }),
  source_type: z.enum(["custom", "task", "event", "budget", "habit"]).default("custom"),
  source_id: z.string().uuid().nullable().optional(),
});

export const reminderUpdateSchema = z.object({
  is_read: z.boolean().optional(),
  is_dismissed: z.boolean().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  message: z.string().max(1000).optional(),
  remind_at: z.string().datetime({ offset: true }).optional(),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1).max(120).optional(),
  avatar_url: z.string().max(2000).nullable().optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
  currency: z.string().trim().min(3).max(5).optional(),
  theme: z.enum(["dark", "light", "system"]).optional(),
  notifications_enabled: z.boolean().optional(),
  email_reminders: z.boolean().optional(),
  budget_alerts: z.boolean().optional(),
  daily_digest_time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  onboarding_completed: z.boolean().optional(),
});

export const aiChatRequestSchema = z.object({
  conversationId: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1, "Message cannot be empty").max(4000),
});

export const aiConfirmActionSchema = z.object({
  messageId: z.string().uuid(),
  decision: z.enum(["confirm", "cancel"]),
});

export const aiInsightRequestSchema = z.object({
  type: z.enum(["daily", "goals", "habits", "finance", "note_summary"]),
  noteId: z.string().uuid().optional(),
});
