"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Archive,
  ArchiveRestore,
  Bold,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Loader2,
  NotebookPen,
  Pin,
  PinOff,
  Plus,
  Quote,
  Save,
  Search,
  Sparkles,
  Trash2,
  Underline,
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ListPageSkeleton } from "@/components/common/LoadingSkeletons";
import { sanitizeHtml } from "@/lib/sanitize";
import type { Note } from "@/types/database";

const NOTE_CATEGORIES = [
  "General",
  "Engineering",
  "Personal",
  "Study",
  "Ideas",
  "Meeting",
  "Finance",
];

export function NotesClient({
  openaiConfigured,
  supabaseConfigured = true,
}: {
  openaiConfigured: boolean;
  supabaseConfigured?: boolean;
}) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [archiveTab, setArchiveTab] = useState<"active" | "archived">("active");

  // Editor state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [tagsInput, setTagsInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const fetchNotes = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/notes");
      if (!res.ok) throw new Error("Failed to load notes");
      const json = await res.json();
      setNotes(json.notes ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load notes");
    } finally {
      setLoading(false);
    }
  }, [supabaseConfigured]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  const selectNote = (note: Note) => {
    setSelectedId(note.id);
    setTitle(note.title);
    setCategory(note.category || "General");
    setTagsInput((note.tags ?? []).join(", "));
    if (editorRef.current) {
      editorRef.current.innerHTML = sanitizeHtml(
        note.content_html || note.content.replace(/\n/g, "<br/>")
      );
    }
  };

  useEffect(() => {
    const active = notes.find((n) => n.id === selectedId);
    if (active && editorRef.current) {
      editorRef.current.innerHTML = sanitizeHtml(
        active.content_html || active.content.replace(/\n/g, "<br/>")
      );
    }
    // Only sync innerHTML when switching between notes to preserve editor cursor
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const createNewNote = async () => {
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Untitled Note",
          content: "",
          content_html: "<p></p>",
          category: "General",
          tags: [],
        }),
      });
      if (!res.ok) throw new Error("Failed to create note");
      const json = await res.json();
      setNotes((prev) => [json.note, ...prev]);
      selectNote(json.note);
      setArchiveTab("active");
      toast.success("New note created");
    } catch {
      toast.error("Could not create note");
    }
  };

  const saveCurrentNote = async () => {
    if (!selectedNote) return;
    setSaving(true);
    try {
      const html = sanitizeHtml(editorRef.current?.innerHTML || "");
      const plainText = editorRef.current?.innerText || "";
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/notes/${selectedNote.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Untitled Note",
          content: plainText,
          content_html: html,
          category,
          tags,
        }),
      });
      if (!res.ok) throw new Error("Failed to save note");
      const json = await res.json();
      setNotes((prev) =>
        prev.map((n) => (n.id === json.note.id ? json.note : n))
      );
      toast.success("Note saved");
    } catch {
      toast.error("Could not save note");
    } finally {
      setSaving(false);
    }
  };

  const togglePin = async (note: Note) => {
    try {
      const res = await fetch(`/api/notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_pinned: !note.is_pinned }),
      });
      if (!res.ok) throw new Error();
      fetchNotes();
    } catch {
      toast.error("Could not update pin state");
    }
  };

  const toggleArchive = async (note: Note) => {
    try {
      const res = await fetch(`/api/notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_archived: !note.is_archived }),
      });
      if (!res.ok) throw new Error();
      toast.success(note.is_archived ? "Restored from archive" : "Note archived");
      fetchNotes();
    } catch {
      toast.error("Could not update archive state");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/notes/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      toast.success("Note deleted");
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
      fetchNotes();
    } catch {
      toast.error("Could not delete note");
    }
  };

  const summarizeNote = async () => {
    if (!selectedNote) return;
    if (!openaiConfigured) {
      toast.error("Configure OPENAI_API_KEY in .env.local to summarize notes.");
      return;
    }
    setSummarizing(true);
    try {
      await saveCurrentNote();
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "note_summary",
          noteId: selectedNote.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Summarization failed");
      setNotes((prev) =>
        prev.map((n) =>
          n.id === selectedNote.id ? { ...n, summary: json.summary } : n
        )
      );
      toast.success("AI summary generated & saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Summarization failed");
    } finally {
      setSummarizing(false);
    }
  };

  const execFormat = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
  };

  const filteredNotes = useMemo(() => {
    return notes
      .filter((n) =>
        archiveTab === "archived" ? n.is_archived : !n.is_archived
      )
      .filter((n) => categoryFilter === "all" || n.category === categoryFilter)
      .filter((n) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned));
  }, [notes, archiveTab, categoryFilter, search]);

  if (loading) return <ListPageSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Notes & Knowledge Base
          </h1>
          <p className="text-sm text-muted-foreground">
            Capture rich notes, organize with tags, and generate instant AI summaries.
          </p>
        </div>
        <Button onClick={createNewNote}>
          <Plus className="mr-1.5 h-4 w-4" />
          New Note
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Notes Sidebar */}
        <div className="space-y-3">
          <Tabs
            value={archiveTab}
            onValueChange={(v) => setArchiveTab(v as "active" | "archived")}
          >
            <TabsList className="w-full">
              <TabsTrigger value="active" className="flex-1">
                Active
              </TabsTrigger>
              <TabsTrigger value="archived" className="flex-1">
                Archived
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search notes or tags..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[125px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {NOTE_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredNotes.length === 0 ? (
              <EmptyState
                icon={NotebookPen}
                title="No notes found"
                description="Create a note to capture ideas, study guides, or meeting takeaways."
              />
            ) : (
              filteredNotes.map((note) => (
                <Card
                  key={note.id}
                  onClick={() => selectNote(note)}
                  className={`cursor-pointer transition-all ${
                    selectedId === note.id
                      ? "border-primary bg-primary/10"
                      : "hover:border-primary/40"
                  }`}
                >
                  <CardContent className="p-3.5 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm truncate">
                        {note.title}
                      </h3>
                      {note.is_pinned && (
                        <Pin className="h-3.5 w-3.5 text-primary shrink-0" />
                      )}
                    </div>
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {note.content || "Empty note..."}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Badge variant="outline" className="text-[10px]">
                        {note.category}
                      </Badge>
                      {note.tags.slice(0, 3).map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="text-[10px]"
                        >
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Rich Text Editor */}
        <Card className="lg:col-span-2">
          {!selectedNote ? (
            <CardContent className="flex h-[520px] flex-col items-center justify-center text-center p-6">
              <NotebookPen className="mb-3 h-10 w-10 text-primary/70" />
              <h3 className="font-semibold">Select or create a note</h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Choose a note from the left panel to edit with rich formatting or
                generate an AI summary.
              </p>
              <Button className="mt-4" onClick={createNewNote}>
                <Plus className="mr-1.5 h-4 w-4" />
                Create Note
              </Button>
            </CardContent>
          ) : (
            <>
              <CardHeader className="border-b border-border/70 space-y-3 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Note title..."
                    className="text-lg font-bold border-transparent bg-transparent px-0 focus-visible:ring-0 flex-1 min-w-[200px]"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={summarizeNote}
                      disabled={summarizing}
                    >
                      {summarizing ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
                      )}
                      AI Summarize
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => togglePin(selectedNote)}
                      title={selectedNote.is_pinned ? "Unpin" : "Pin note"}
                    >
                      {selectedNote.is_pinned ? (
                        <PinOff className="h-4 w-4 text-primary" />
                      ) : (
                        <Pin className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => toggleArchive(selectedNote)}
                      title={selectedNote.is_archived ? "Unarchive" : "Archive"}
                    >
                      {selectedNote.is_archived ? (
                        <ArchiveRestore className="h-4 w-4" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="hover:text-destructive"
                      onClick={() => setDeleteTarget(selectedNote)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <Button size="sm" onClick={saveCurrentNote} disabled={saving}>
                      {saving ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      Save
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <Label className="text-xs shrink-0">Category:</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {NOTE_CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-xs shrink-0">Tags:</Label>
                    <Input
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="architecture, study, ideas"
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                {/* Rich Text Toolbar */}
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border/70 bg-background/50 p-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => execFormat("bold")}
                    title="Bold"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => execFormat("italic")}
                    title="Italic"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => execFormat("underline")}
                    title="Underline"
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => execFormat("formatBlock", "<h2>")}
                    title="Heading"
                  >
                    <Heading2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => execFormat("insertUnorderedList")}
                    title="Bullet List"
                  >
                    <List className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => execFormat("insertOrderedList")}
                    title="Numbered List"
                  >
                    <ListOrdered className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => execFormat("formatBlock", "<blockquote>")}
                    title="Quote"
                  >
                    <Quote className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  className="prose-lifeos min-h-[280px] rounded-xl border border-border/60 bg-background/40 p-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />

                {selectedNote.summary && (
                  <div className="rounded-xl border border-primary/35 bg-primary/5 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Note Summary
                    </div>
                    <div className="prose-lifeos text-xs text-muted-foreground">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {selectedNote.summary}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </CardContent>
            </>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Note"
        description={`Delete "${deleteTarget?.title}" permanently?`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}
