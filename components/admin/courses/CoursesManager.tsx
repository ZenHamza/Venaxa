"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Download, ExternalLink, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createCourse, deleteCourse, setCoursePublished, updateCourse } from "@/app/actions/courses";

export type AdminCourse = {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnail: string;
  tags: string[];
  order: number;
  isPublished: boolean;
  downloadUrl: string | null;
  mdxContent: string;
};

const STARTER = `# Course title

One short paragraph about who this course is for and what changes after they finish it.

<!-- preview-end -->

## What you will learn

- Outcome one
- Outcome two
- Outcome three

## First section

Write the lesson here.

## Practice

Give one exercise the member can finish today.
`;

export function CoursesManager({ initial }: { initial: AdminCourse[] }) {
  const [courses, setCourses] = React.useState(initial);
  const [editing, setEditing] = React.useState<AdminCourse | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [confirmId, setConfirmId] = React.useState<string | null>(null);

  const togglePublish = async (course: AdminCourse, isPublished: boolean) => {
    setBusyId(course.id);
    setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, isPublished } : c)));
    try {
      const result = await setCoursePublished(course.id, isPublished);
      if (!result.ok) {
        setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, isPublished: !isPublished } : c)));
        toast.error("Couldn't update the course", { description: result.error });
      }
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (course: AdminCourse) => {
    setBusyId(course.id);
    try {
      const result = await deleteCourse(course.id);
      if (!result.ok) {
        toast.error("Couldn't delete the course", { description: result.error });
        return;
      }
      setCourses((prev) => prev.filter((c) => c.id !== course.id));
      setConfirmId(null);
      toast.success(`${course.title} deleted`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="courses-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="courses-heading" className="text-base font-semibold text-foreground">
            Courses
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            What members see in the library and on the public catalogue. Downloads are member-only.
          </p>
        </div>
        <Button type="button" onClick={() => setCreating(true)}>
          <Plus />
          Add course
        </Button>
      </div>

      <ul className="flex flex-col gap-3">
        {courses.map((course) => (
          <li key={course.id} className="rounded-xl border border-border bg-card/40 p-4">
            <div className="flex flex-wrap items-start gap-4">
              <span className="relative aspect-[16/9] w-32 shrink-0 overflow-hidden rounded-lg border border-border bg-background">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={course.thumbnail || "/courses/default.svg"} alt="" className="size-full object-cover" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">{course.title}</p>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                      course.isPublished
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    {course.isPublished ? "Published" : "Draft"}
                  </span>
                  {course.downloadUrl ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                      <Download className="size-3" />
                      Files
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">/{course.slug}</p>
                <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{course.description}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span>order {course.order}</span>
                  {course.tags.length > 0 ? <span>· {course.tags.join(" · ")}</span> : null}
                  <span>· {course.mdxContent.trim().split(/\s+/).filter(Boolean).length} words</span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Switch
                  checked={course.isPublished}
                  onCheckedChange={(v) => void togglePublish(course, v)}
                  disabled={busyId === course.id}
                  aria-label={`${course.isPublished ? "Unpublish" : "Publish"} ${course.title}`}
                />
                <Button asChild variant="ghost" size="icon" className="size-9" aria-label={`Preview ${course.title}`}>
                  <Link href={`/courses/${course.slug}`} target="_blank">
                    <ExternalLink className="size-4" />
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  onClick={() => setEditing(course)}
                  aria-label={`Edit ${course.title}`}
                >
                  <Pencil className="size-4" />
                </Button>
                {confirmId === course.id ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => void remove(course)}
                    disabled={busyId === course.id}
                  >
                    {busyId === course.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
                    Confirm
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-9"
                    onClick={() => setConfirmId(course.id)}
                    aria-label={`Delete ${course.title}`}
                  >
                    <Trash2 className="size-4 text-danger" />
                  </Button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {courses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <BookOpen className="mx-auto size-6 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">No courses yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Add the first one and publish it when it&apos;s ready.</p>
        </div>
      ) : null}

      <CourseDialog
        open={creating}
        onOpenChange={setCreating}
        title="Add a course"
        initial={null}
        onSaved={(saved) => setCourses((prev) => [...prev, saved].sort((a, b) => a.order - b.order))}
      />
      <CourseDialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        title={`Edit ${editing?.title ?? "course"}`}
        initial={editing}
        onSaved={(saved) => {
          setCourses((prev) => prev.map((c) => (c.id === saved.id ? saved : c)).sort((a, b) => a.order - b.order));
          setEditing(null);
        }}
      />
    </section>
  );
}

function CourseDialog({
  open,
  onOpenChange,
  title,
  initial,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initial: AdminCourse | null;
  onSaved: (course: AdminCourse) => void;
}) {
  const [form, setForm] = React.useState({
    slug: "",
    title: "",
    description: "",
    thumbnail: "",
    tags: "",
    order: 10,
    isPublished: false,
    downloadUrl: "",
    mdxContent: STARTER,
  });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setForm({
        slug: initial.slug,
        title: initial.title,
        description: initial.description,
        thumbnail: initial.thumbnail,
        tags: initial.tags.join(", "),
        order: initial.order,
        isPublished: initial.isPublished,
        downloadUrl: initial.downloadUrl ?? "",
        mdxContent: initial.mdxContent,
      });
    } else {
      const nextOrder = 10;
      setForm({
        slug: "",
        title: "",
        description: "",
        thumbnail: "",
        tags: "",
        order: nextOrder,
        isPublished: false,
        downloadUrl: "",
        mdxContent: STARTER,
      });
    }
  }, [open, initial]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        slug: form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        title: form.title,
        description: form.description,
        thumbnail: form.thumbnail,
        tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        order: Number(form.order),
        isPublished: form.isPublished,
        downloadUrl: form.downloadUrl,
        mdxContent: form.mdxContent,
      };

      const result = initial ? await updateCourse({ ...payload, id: initial.id }) : await createCourse(payload);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      onSaved({
        id: result.id ?? initial?.id ?? "",
        ...payload,
        downloadUrl: payload.downloadUrl || null,
        tags: payload.tags,
      });
      onOpenChange(false);
      toast.success(initial ? "Course updated" : "Course added");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-w-3xl">
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              Published courses appear in the public catalogue and the member library. The download link is only shown to
              active members.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title">
                <Input value={form.title} onChange={(e) => set("title", e.target.value)} required />
              </Field>
              <Field label="Slug" hint="URL: /courses/<slug>">
                <Input
                  value={form.slug}
                  onChange={(e) => set("slug", e.target.value.toLowerCase())}
                  placeholder="generated from the title"
                  className="font-mono"
                />
              </Field>
            </div>

            <Field label="Short description" hint="Shown on cards and the course page.">
              <Textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={2}
                required
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Thumbnail path" hint="e.g. /courses/photoshop.svg">
                <Input
                  value={form.thumbnail}
                  onChange={(e) => set("thumbnail", e.target.value)}
                  placeholder="/courses/default.svg"
                  className="font-mono"
                />
              </Field>
              <Field label="Tags" hint="Comma separated, up to 8.">
                <Input value={form.tags} onChange={(e) => set("tags", e.target.value)} placeholder="design, beginners" />
              </Field>
              <Field label="Order" hint="Lower numbers appear first.">
                <Input
                  type="number"
                  min={0}
                  max={999}
                  value={String(form.order)}
                  onChange={(e) => set("order", Number(e.target.value))}
                />
              </Field>
              <Field label="Download URL" hint="Google Drive folder or file. Leave empty for none.">
                <Input
                  value={form.downloadUrl}
                  onChange={(e) => set("downloadUrl", e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="font-mono"
                />
              </Field>
            </div>

            <label className="flex items-center gap-3 text-sm text-foreground">
              <Switch checked={form.isPublished} onCheckedChange={(v) => set("isPublished", v)} />
              Publish immediately
            </label>

            <Field label="Lesson (MDX)" hint="Markdown plus the <!-- preview-end --> marker for the public preview.">
              <Textarea
                value={form.mdxContent}
                onChange={(e) => set("mdxContent", e.target.value)}
                rows={16}
                className="font-mono text-xs leading-relaxed"
                spellCheck={false}
                required
              />
            </Field>

            {error ? (
              <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="animate-spin" />
                  Saving…
                </>
              ) : initial ? (
                "Save changes"
              ) : (
                "Add course"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {children}
      {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}
