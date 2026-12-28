"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Conversation, Message } from "@/types/database";

const SUGGESTED_PROMPTS = [
  "Plan my day. I need to study programming, complete my project and exercise.",
  "Create a high-priority task to review my quarterly goals tomorrow morning.",
  "Analyze my monthly spending and suggest realistic budget improvements.",
  "Suggest 2 high-impact personal goals with milestones based on my current tasks.",
  "Build a weekly plan balancing deep work, fitness habits, and rest.",
];

export function AssistantClient({
  openaiConfigured,
  supabaseConfigured,
}: {
  openaiConfigured: boolean;
  supabaseConfigured: boolean;
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [sending, setSending] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoadingConvos(false);
      return;
    }
    setLoadingConvos(true);
    try {
      const res = await fetch("/api/ai/conversations");
      if (!res.ok) return;
      const json = await res.json();
      setConversations(json.conversations ?? []);
    } finally {
      setLoadingConvos(false);
    }
  }, [supabaseConfigured]);

  const loadMessages = useCallback(async (convId: string) => {
    try {
      const res = await fetch(`/api/ai/conversations/${convId}`);
      if (!res.ok) throw new Error("Failed to load messages");
      const json = await res.json();
      setMessages(json.messages ?? []);
    } catch {
      toast.error("Could not load conversation history");
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (activeConversationId) {
      loadMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId, loadMessages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const startNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
  };

  const deleteConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/ai/conversations/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete conversation");
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
        setMessages([]);
      }
      toast.success("Conversation deleted");
    } catch {
      toast.error("Could not delete conversation");
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    if (!openaiConfigured) {
      toast.error(
        "OpenAI API is not configured. Add OPENAI_API_KEY to .env.local."
      );
      return;
    }

    if (!textOverride) setInput("");
    setSending(true);

    // Optimistic user bubble
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: Message = {
      id: tempId,
      conversation_id: activeConversationId || "new",
      user_id: "me",
      role: "user",
      content,
      tool_calls: null,
      pending_action: null,
      action_status: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConversationId,
          message: content,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "AI assistant error");
      }

      if (!activeConversationId && json.conversationId) {
        setActiveConversationId(json.conversationId);
        loadConversations();
      }

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        json.userMessage,
        json.assistantMessage,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      toast.error(
        err instanceof Error ? err.message : "Failed to contact AI assistant"
      );
    } finally {
      setSending(false);
    }
  };

  const handleActionDecision = async (
    messageId: string,
    decision: "confirm" | "cancel"
  ) => {
    setConfirmingId(messageId);
    try {
      const res = await fetch("/api/ai/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, decision }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Confirmation failed");

      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? json.message : m))
      );

      if (decision === "confirm") {
        toast.success(
          `Confirmed and saved ${json.executedCount} item(s) to LifeOS!`
        );
      } else {
        toast.info("Action cancelled");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-4 h-[calc(100vh-9.5rem)] min-h-[560px]">
      {/* Chat History Sidebar */}
      <Card className="flex flex-col overflow-hidden lg:col-span-1">
        <CardHeader className="border-b border-border/70 p-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold">Conversations</CardTitle>
            <Button size="sm" variant="outline" onClick={startNewConversation}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              New
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-2 space-y-1">
          {loadingConvos ? (
            <p className="p-4 text-xs text-muted-foreground">Loading history...</p>
          ) : conversations.length === 0 ? (
            <p className="p-4 text-xs text-muted-foreground">
              No saved conversations yet. Start chatting to save your history.
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  activeConversationId === conv.id
                    ? "bg-primary/15 text-foreground font-medium"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
                onClick={() => setActiveConversationId(conv.id)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate">{conv.title}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 hover:text-destructive shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConversation(conv.id);
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Main Chat Panel */}
      <Card className="flex flex-col overflow-hidden lg:col-span-3">
        <CardHeader className="border-b border-border/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base">LifeOS AI Assistant</CardTitle>
                <CardDescription className="text-xs">
                  Context-aware planner with server-validated tool execution
                </CardDescription>
              </div>
            </div>
            <Badge variant={openaiConfigured ? "success" : "warning"}>
              {openaiConfigured ? "OpenAI Ready" : "API Key Required"}
            </Badge>
          </div>
        </CardHeader>

        {/* Message Stream */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-4">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-semibold">
                What would you like to organize today?
              </h2>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Ask LifeOS AI to plan your day, create tasks, suggest goals, summarize
                notes, or analyze your spending. Changes require your confirmation
                before saving.
              </p>

              <div className="mt-6 grid w-full max-w-2xl gap-2 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-xl border border-border/80 bg-background/50 p-3 text-left text-xs text-muted-foreground transition-all hover:border-primary/50 hover:bg-primary/5 hover:text-foreground"
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary mt-0.5">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] space-y-3 rounded-2xl px-4 py-3 text-sm ${
                      isUser
                        ? "bg-primary text-primary-foreground"
                        : "border border-border/70 bg-background/60"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="prose-lifeos leading-relaxed">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}

                    {/* Confirmation Card for Proposed Schedule / Destructive Actions */}
                    {msg.pending_action && (
                      <div
                        className={`rounded-xl border p-3.5 space-y-2.5 ${
                          msg.pending_action.destructive
                            ? "border-destructive/40 bg-destructive/10"
                            : "border-primary/40 bg-primary/10"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            {msg.pending_action.destructive ? (
                              <AlertTriangle className="h-4 w-4 text-destructive" />
                            ) : (
                              <Sparkles className="h-4 w-4 text-primary" />
                            )}
                            <span>{msg.pending_action.summary}</span>
                          </div>
                          <Badge
                            variant={
                              msg.action_status === "executed"
                                ? "success"
                                : msg.action_status === "cancelled"
                                ? "secondary"
                                : "warning"
                            }
                            className="capitalize text-[10px]"
                          >
                            {msg.action_status || "pending"}
                          </Badge>
                        </div>

                        <div className="space-y-1.5">
                          {msg.pending_action.items.map((item, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between rounded-lg bg-background/70 px-2.5 py-1.5 text-xs"
                            >
                              <span className="font-medium truncate">
                                [{item.type.replace("_", " ")}] {item.title}
                              </span>
                              {item.details && (
                                <span className="ml-2 text-[11px] text-muted-foreground truncate max-w-[45%]">
                                  {item.details}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>

                        {msg.action_status === "pending" && (
                          <div className="flex items-center gap-2 pt-1">
                            <Button
                              size="sm"
                              variant={
                                msg.pending_action.destructive
                                  ? "destructive"
                                  : "default"
                              }
                              className="h-8 text-xs"
                              disabled={confirmingId === msg.id}
                              onClick={() =>
                                handleActionDecision(msg.id, "confirm")
                              }
                            >
                              {confirmingId === msg.id ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              {msg.pending_action.destructive
                                ? "Confirm Deletion"
                                : "Approve & Save to LifeOS"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              disabled={confirmingId === msg.id}
                              onClick={() =>
                                handleActionDecision(msg.id, "cancel")
                              }
                            >
                              <X className="mr-1 h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </div>
                        )}

                        {msg.action_status === "executed" && (
                          <p className="flex items-center gap-1.5 text-xs text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Saved to your LifeOS database.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  {isUser && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground mt-0.5">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-border/70 bg-background/60 px-4 py-2.5 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                Thinking with your LifeOS context...
              </div>
            </div>
          )}
        </div>

        {/* Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="border-t border-border/70 p-3 flex items-center gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              openaiConfigured
                ? 'Try: "Plan my day. I need to study programming, complete my project and exercise."'
                : "Configure OPENAI_API_KEY in .env.local to chat with LifeOS AI"
            }
            disabled={sending || !openaiConfigured}
          />
          <Button
            type="submit"
            disabled={sending || !input.trim() || !openaiConfigured}
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
