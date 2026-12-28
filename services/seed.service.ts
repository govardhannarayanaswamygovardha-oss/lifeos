import type { SupabaseClient } from "@supabase/supabase-js";
import { getDateStringInTimezone, getMonthStringInTimezone } from "@/lib/date";

function shiftDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export async function seedDemoDataForUser(
  supabase: SupabaseClient,
  userId: string,
  timeZone = "Asia/Kolkata",
  currency = "INR"
) {
  const today = getDateStringInTimezone(new Date(), timeZone);
  const currentMonth = getMonthStringInTimezone(new Date(), timeZone);
  const prevMonth = shiftDate(`${currentMonth}-01`, -5).slice(0, 7);

  // Tasks
  const { data: tasks } = await supabase
    .from("tasks")
    .insert([
      {
        user_id: userId,
        title: "Review TypeScript system architecture",
        description: "Audit API routes, Zod validators, and Supabase RLS policies.",
        status: "in_progress",
        priority: "high",
        category: "Engineering",
        due_date: new Date(Date.now() + 3 * 3600_000).toISOString(),
        estimated_minutes: 60,
      },
      {
        user_id: userId,
        title: "Evening 5km run & mobility",
        description: "Zone 2 cardio followed by 10 minutes of stretching.",
        status: "todo",
        priority: "medium",
        category: "Health",
        due_date: new Date(Date.now() + 6 * 3600_000).toISOString(),
        is_recurring: true,
        recurrence_rule: "daily",
        estimated_minutes: 45,
      },
      {
        user_id: userId,
        title: "Pay broadband & cloud hosting bills",
        description: "Verify monthly recurring utilities before due date.",
        status: "completed",
        priority: "medium",
        category: "Finance",
        due_date: new Date(Date.now() - 12 * 3600_000).toISOString(),
        completed_at: new Date(Date.now() - 4 * 3600_000).toISOString(),
        estimated_minutes: 15,
      },
      {
        user_id: userId,
        title: "Prepare Q1 career roadmap notes",
        description: "Draft target certifications and project milestones.",
        status: "todo",
        priority: "urgent",
        category: "Career",
        due_date: new Date(Date.now() + 24 * 3600_000).toISOString(),
        estimated_minutes: 90,
      },
    ])
    .select("id");

  // Events
  const now = Date.now();
  await supabase.from("events").insert([
    {
      user_id: userId,
      title: "Deep Work: Full-Stack Build Sprint",
      description: "Focused coding block with notifications muted.",
      start_time: new Date(now + 2 * 3600_000).toISOString(),
      end_time: new Date(now + 4 * 3600_000).toISOString(),
      category: "Work",
      color: "#7c3aed",
      location: "Home Office",
      reminder_minutes: 15,
    },
    {
      user_id: userId,
      title: "Weekly Personal Review & Budget Check",
      description: "Review habits, open goals, and monthly budget categories.",
      start_time: new Date(now + 26 * 3600_000).toISOString(),
      end_time: new Date(now + 27 * 3600_000).toISOString(),
      category: "Planning",
      color: "#2563eb",
      location: "Desk",
      reminder_minutes: 30,
    },
  ]);

  // Goals & Milestones
  const { data: goal1 } = await supabase
    .from("goals")
    .insert({
      user_id: userId,
      title: "Launch Side SaaS Product",
      description: "Design, build, and onboard first 25 beta users.",
      category: "Career",
      target_date: shiftDate(today, 60),
      status: "active",
      progress: 50,
      color: "#8b5cf6",
    })
    .select("id")
    .single();

  if (goal1) {
    await supabase.from("goal_milestones").insert([
      {
        goal_id: goal1.id,
        user_id: userId,
        title: "Finalize MVP schema & auth",
        is_completed: true,
        completed_at: new Date().toISOString(),
        position: 0,
      },
      {
        goal_id: goal1.id,
        user_id: userId,
        title: "Ship beta landing page & onboarding",
        is_completed: false,
        position: 1,
      },
    ]);
  }

  const { data: goal2 } = await supabase
    .from("goals")
    .insert({
      user_id: userId,
      title: "Build 6-Month Emergency Fund",
      description: "Automate monthly savings into high-liquidity reserve.",
      category: "Finance",
      target_date: shiftDate(today, 180),
      status: "active",
      progress: 60,
      color: "#10b981",
    })
    .select("id")
    .single();

  if (goal2) {
    await supabase.from("goal_milestones").insert([
      {
        goal_id: goal2.id,
        user_id: userId,
        title: "Reach first ₹1,00,000 milestone",
        is_completed: true,
        completed_at: new Date().toISOString(),
        position: 0,
      },
      {
        goal_id: goal2.id,
        user_id: userId,
        title: "Automate SIP & emergency transfer",
        is_completed: true,
        completed_at: new Date().toISOString(),
        position: 1,
      },
      {
        goal_id: goal2.id,
        user_id: userId,
        title: "Reach full ₹3,00,000 reserve",
        is_completed: false,
        position: 2,
      },
    ]);
  }

  // Habits + Logs
  const { data: habits } = await supabase
    .from("habits")
    .insert([
      {
        user_id: userId,
        title: "Morning Deep Reading (20 mins)",
        category: "Learning",
        frequency: "daily",
        target_per_week: 7,
        color: "#8b5cf6",
        icon: "book",
      },
      {
        user_id: userId,
        title: "Workout / 8,000 Steps",
        category: "Health",
        frequency: "daily",
        target_per_week: 6,
        color: "#10b981",
        icon: "flame",
      },
      {
        user_id: userId,
        title: "Zero Impulse Spending",
        category: "Finance",
        frequency: "daily",
        target_per_week: 7,
        color: "#f59e0b",
        icon: "wallet",
      },
    ])
    .select("id");

  if (habits && habits.length > 0) {
    const habitLogs = [];
    for (const h of habits) {
      for (let i = 0; i < 6; i += 1) {
        if (i === 3) continue; // realistic variation
        habitLogs.push({
          habit_id: h.id,
          user_id: userId,
          log_date: shiftDate(today, -i),
          completed: true,
        });
      }
    }
    await supabase
      .from("habit_logs")
      .upsert(habitLogs, { onConflict: "habit_id,log_date" });
  }

  // Finance Transactions & Budgets
  await supabase.from("transactions").insert([
    {
      user_id: userId,
      type: "income",
      amount: 95000,
      currency,
      category: "Salary",
      description: "Monthly Software Engineering Salary",
      merchant: "Employer Payroll",
      transaction_date: `${currentMonth}-01`,
      payment_method: "Bank Transfer",
    },
    {
      user_id: userId,
      type: "expense",
      amount: 18500,
      currency,
      category: "Housing",
      description: "Apartment Rent & Maintenance",
      merchant: "Property Management",
      transaction_date: `${currentMonth}-03`,
      payment_method: "UPI",
    },
    {
      user_id: userId,
      type: "expense",
      amount: 4250,
      currency,
      category: "Groceries",
      description: "Weekly Fresh Groceries & Pantry",
      merchant: "BigBasket",
      transaction_date: today,
      payment_method: "UPI",
    },
    {
      user_id: userId,
      type: "expense",
      amount: 1950,
      currency,
      category: "Dining",
      description: "Team Lunch & Coffee",
      merchant: "Third Wave Coffee",
      transaction_date: shiftDate(today, -2),
      payment_method: "Credit Card",
    },
    {
      user_id: userId,
      type: "expense",
      amount: 1499,
      currency,
      category: "Subscriptions",
      description: "Cloud & AI Productivity Tools",
      merchant: "Vercel / OpenAI",
      transaction_date: shiftDate(today, -4),
      payment_method: "Credit Card",
    },
    {
      user_id: userId,
      type: "income",
      amount: 92000,
      currency,
      category: "Salary",
      description: "Previous Month Salary",
      merchant: "Employer Payroll",
      transaction_date: `${prevMonth}-01`,
      payment_method: "Bank Transfer",
    },
    {
      user_id: userId,
      type: "expense",
      amount: 27400,
      currency,
      category: "Housing",
      description: "Rent & Utilities",
      merchant: "Property Management",
      transaction_date: `${prevMonth}-05`,
      payment_method: "Bank Transfer",
    },
  ]);

  await supabase.from("budgets").insert([
    {
      user_id: userId,
      kind: "category_budget",
      name: "Groceries Monthly Cap",
      category: "Groceries",
      amount_limit: 8000,
      month: currentMonth,
      alert_threshold: 80,
    },
    {
      user_id: userId,
      kind: "category_budget",
      name: "Dining & Cafes Cap",
      category: "Dining",
      amount_limit: 4000,
      month: currentMonth,
      alert_threshold: 80,
    },
    {
      user_id: userId,
      kind: "savings_goal",
      name: "Emergency Reserve Fund",
      category: "Savings",
      amount_limit: 300000,
      current_saved: 180000,
      month: "savings",
      target_date: shiftDate(today, 180),
      alert_threshold: 90,
    },
  ]);

  // Notes
  await supabase.from("notes").insert([
    {
      user_id: userId,
      title: "System Design Checklist for Production Apps",
      content:
        "1. Enforce Row Level Security on every user-owned PostgreSQL table.\n2. Validate all API inputs with Zod schemas.\n3. Rate-limit AI endpoints and require explicit confirmation for destructive or batch writes.\n4. Keep timezone conversions explicit using IANA timezones.",
      content_html:
        "<p><strong>Production Checklist</strong></p><ul><li>Enforce Row Level Security on every user-owned PostgreSQL table.</li><li>Validate all API inputs with Zod schemas.</li><li>Rate-limit AI endpoints and require explicit confirmation for batch writes.</li><li>Keep timezone conversions explicit using IANA timezones.</li></ul>",
      category: "Engineering",
      tags: ["architecture", "security", "nextjs"],
      is_pinned: true,
    },
    {
      user_id: userId,
      title: "Weekly Reflection & Focus Areas",
      content:
        "Energy is highest between 8:30 AM and 12:00 PM. Reserve mornings for deep engineering work and schedule admin/finance reviews after 4:00 PM.",
      content_html:
        "<p>Energy is highest between 8:30 AM and 12:00 PM. Reserve mornings for deep engineering work and schedule admin/finance reviews after 4:00 PM.</p>",
      category: "Personal",
      tags: ["reflection", "productivity"],
      is_pinned: false,
    },
  ]);

  return { seededTasks: tasks?.length ?? 0 };
}

export async function clearAllUserData(
  supabase: SupabaseClient,
  userId: string
) {
  await Promise.all([
    supabase.from("reminders").delete().eq("user_id", userId),
    supabase.from("messages").delete().eq("user_id", userId),
    supabase.from("conversations").delete().eq("user_id", userId),
    supabase.from("notes").delete().eq("user_id", userId),
    supabase.from("budgets").delete().eq("user_id", userId),
    supabase.from("transactions").delete().eq("user_id", userId),
    supabase.from("habit_logs").delete().eq("user_id", userId),
    supabase.from("habits").delete().eq("user_id", userId),
    supabase.from("goal_milestones").delete().eq("user_id", userId),
    supabase.from("goals").delete().eq("user_id", userId),
    supabase.from("events").delete().eq("user_id", userId),
    supabase.from("tasks").delete().eq("user_id", userId),
  ]);
}
