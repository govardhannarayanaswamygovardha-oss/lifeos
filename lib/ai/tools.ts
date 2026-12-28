import type { ChatCompletionTool } from "openai/resources/chat/completions";
import { z } from "zod";
import {
  eventCreateSchema,
  goalCreateSchema,
  habitCreateSchema,
  taskCreateSchema,
} from "@/lib/validators/schemas";

export const AI_TOOL_DEFINITIONS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "create_task",
      description:
        "Create a single non-destructive task in the user's LifeOS task list from natural language.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Concise actionable task title" },
          description: { type: "string", description: "Optional task notes" },
          priority: {
            type: "string",
            enum: ["low", "medium", "high", "urgent"],
          },
          category: { type: "string", description: "Category like Work, Study, Health, Personal, Finance" },
          due_date: {
            type: "string",
            description: "Optional ISO-8601 datetime with timezone offset",
          },
          estimated_minutes: { type: "number" },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_daily_schedule",
      description:
        "Generate a structured daily or weekly schedule of calendar events and tasks and ask the user for explicit confirmation before saving them.",
      parameters: {
        type: "object",
        properties: {
          summary: {
            type: "string",
            description: "Short summary of the proposed schedule",
          },
          events: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                start_time: {
                  type: "string",
                  description: "ISO-8601 datetime with timezone offset",
                },
                end_time: {
                  type: "string",
                  description: "ISO-8601 datetime with timezone offset",
                },
                category: { type: "string" },
                color: { type: "string" },
              },
              required: ["title", "start_time", "end_time"],
            },
          },
          tasks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                priority: { type: "string", enum: ["low", "medium", "high", "urgent"] },
                category: { type: "string" },
                due_date: { type: "string" },
                estimated_minutes: { type: "number" },
              },
              required: ["title"],
            },
          },
        },
        required: ["summary", "events"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_goal",
      description:
        "Suggest a structured personal goal with milestones and ask the user for confirmation before saving.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          category: { type: "string" },
          target_date: { type: "string", description: "YYYY-MM-DD" },
          milestones: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
              },
              required: ["title"],
            },
          },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_habit",
      description:
        "Propose a new habit for the user's habit tracker and ask for confirmation before saving.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          category: { type: "string" },
          frequency: { type: "string", enum: ["daily", "weekdays", "weekly"] },
          target_per_week: { type: "number" },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_delete_task",
      description:
        "Request explicit user confirmation before deleting a task by its exact ID.",
      parameters: {
        type: "object",
        properties: {
          task_id: { type: "string", description: "UUID of the task to delete" },
          title: { type: "string", description: "Title of the task for confirmation display" },
          reason: { type: "string" },
        },
        required: ["task_id", "title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_delete_event",
      description:
        "Request explicit user confirmation before deleting a calendar event by its exact ID.",
      parameters: {
        type: "object",
        properties: {
          event_id: { type: "string", description: "UUID of the event to delete" },
          title: { type: "string" },
          reason: { type: "string" },
        },
        required: ["event_id", "title"],
      },
    },
  },
];

export const proposeScheduleArgsSchema = z.object({
  summary: z.string().min(1).max(400),
  events: z.array(eventCreateSchema).max(15).default([]),
  tasks: z.array(taskCreateSchema).max(15).default([]),
});

export const proposeGoalArgsSchema = goalCreateSchema;
export const proposeHabitArgsSchema = habitCreateSchema;

export const proposeDeleteTaskSchema = z.object({
  task_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  reason: z.string().max(300).optional(),
});

export const proposeDeleteEventSchema = z.object({
  event_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  reason: z.string().max(300).optional(),
});
