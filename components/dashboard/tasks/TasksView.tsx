"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ClipboardList, Clock, ExternalLink, Loader2, RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { uploadReceipt } from "@/lib/upload";
import { submitTaskProof } from "@/app/actions/tasks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileDropzone } from "@/components/dashboard/FileDropzone";

export type TaskStatus = "available" | "pending" | "completed";

/** A task as one member sees it: the task itself plus the state of their own submission. */
export type MemberTask = {
  id: string;
  title: string;
  description: string;
  reward: number;
  url: string | null;
  status: TaskStatus;
  /** Their last proof was rejected, so the task is open to them again. */
  rejected: boolean;
};

type Filter = "all" | TaskStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "available", label: "Available" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
];

export function TasksView({ tasks }: { tasks: MemberTask[] }) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<Filter>("all");
  const [activeId, setActiveId] = React.useState<string | null>(null);

  const counts = React.useMemo(() => {
    const c: Record<Filter, number> = { all: tasks.length, available: 0, pending: 0, completed: 0 };
    for (const t of tasks) c[t.status] += 1;
    return c;
  }, [tasks]);

  const visible = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);
  const active = tasks.find((t) => t.id === activeId) ?? null;
  const potential = tasks.filter((t) => t.status === "available").reduce((s, t) => s + t.reward, 0);

  return (
    <div className="flex flex-col gap-6">
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="gap-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList aria-label="Filter tasks">
            {FILTERS.map((f) => (
              <TabsTrigger key={f.value} value={f.value}>
                {f.label}
                <span className="hidden text-xs tabular-nums opacity-60 sm:inline">{counts[f.value]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold tabular-nums text-primary">PKR {formatAmount(potential)}</span> available to earn
          </p>
        </div>
      </Tabs>

      {visible.length === 0 ? (
        <EmptyState
          className="rounded-xl border border-dashed border-border"
          icon={<ClipboardList />}
          title={filter === "all" ? "No tasks right now" : `No ${filter} tasks`}
          description="New tasks are added every few days."
          action={
            filter === "all" ? (
              <Button asChild size="sm" variant="outline">
                <Link href="/dashboard/courses">Explore courses</Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setFilter("all")}>
                Show all tasks
              </Button>
            )
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((task) => (
            <li key={task.id} className="flex">
              <TaskCard task={task} onOpen={() => setActiveId(task.id)} />
            </li>
          ))}
        </ul>
      )}

      <TaskProofDialog
        task={active}
        onOpenChange={(open) => !open && setActiveId(null)}
        onSubmitted={() => {
          setActiveId(null);
          router.refresh(); // re-read submission state from the server
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function TaskCard({ task, onOpen }: { task: MemberTask; onOpen: () => void }) {
  const available = task.status === "available";

  return (
    <article
      className={cn(
        "group relative flex w-full flex-col gap-4 rounded-xl border border-border bg-[linear-gradient(180deg,#18181A_0%,#121214_100%)] p-5 transition-[transform,border-color] duration-200",
        available && "hover:-translate-y-0.5 hover:border-primary/35",
        task.status === "completed" && "opacity-75",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="grid size-7 place-items-center rounded-md border border-border bg-background text-foreground/80">
            <ClipboardList aria-hidden className="size-3.5" />
          </span>
          Task
        </span>
        {task.status === "pending" && (
          <Badge variant="warning" dot>
            In review
          </Badge>
        )}
        {task.status === "completed" && (
          <Badge variant="success">
            <Check />
            Paid
          </Badge>
        )}
        {available && task.rejected && (
          <Badge variant="destructive">
            <RotateCcw />
            Try again
          </Badge>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-base font-semibold leading-snug text-foreground">{task.title}</h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{task.description}</p>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
        <p className="flex items-baseline gap-1 text-primary">
          <span className="text-xl font-semibold tabular-nums tracking-tight">{formatAmount(task.reward)}</span>
          <span className="text-xs font-medium text-primary/70">PKR</span>
        </p>
        {available ? (
          <Button size="sm" onClick={onOpen} aria-label={`Submit proof for ${task.title}`}>
            Submit Proof
          </Button>
        ) : task.status === "pending" ? (
          <Button size="sm" variant="secondary" disabled>
            <Clock />
            Under review
          </Button>
        ) : (
          <Button size="sm" variant="ghost" disabled>
            <Check />
            Completed
          </Button>
        )}
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */

function TaskProofDialog({
  task,
  onOpenChange,
  onSubmitted,
}: {
  task: MemberTask | null;
  onOpenChange: (open: boolean) => void;
  onSubmitted: () => void;
}) {
  // Keep the last task rendered while the dialog animates out.
  const [shown, setShown] = React.useState<MemberTask | null>(task);
  const [file, setFile] = React.useState<File | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (task) {
      setShown(task);
      setFile(null);
      setError(null);
      setFormError(null);
      setSubmitting(false);
    }
  }, [task]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!shown) return;
    if (!file) {
      setError("Attach a screenshot or PDF as proof.");
      document.getElementById("task-proof")?.focus();
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const uploaded = await uploadReceipt(file);
      if (!uploaded.ok) {
        setFormError(`Proof upload failed: ${uploaded.error}`);
        return;
      }
      const result = await submitTaskProof({ taskId: shown.id, proofUrl: uploaded.url });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      toast.success("Proof submitted", {
        description: `We'll review it and credit PKR ${formatAmount(shown.reward)} once approved.`,
      });
      onSubmitted();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(task)} onOpenChange={(open) => !submitting && onOpenChange(open)}>
      <DialogContent className="max-w-xl">
        {shown && (
          <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
            <DialogHeader>
              <DialogTitle>{shown.title}</DialogTitle>
              <DialogDescription className="whitespace-pre-line">{shown.description}</DialogDescription>
            </DialogHeader>

            <DialogBody className="flex flex-col gap-6">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-4 py-3">
                <div>
                  <p className="text-xs text-muted-foreground">Reward</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-primary">PKR {formatAmount(shown.reward)}</p>
                </div>
                {shown.url && (
                  <Button asChild size="sm" variant="outline">
                    <a href={shown.url} target="_blank" rel="noopener noreferrer">
                      Open task
                      <ExternalLink />
                    </a>
                  </Button>
                )}
              </div>

              {shown.rejected && (
                <p className="rounded-md border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
                  Your last proof for this task wasn&rsquo;t approved. Check the steps and upload a clearer screenshot.
                </p>
              )}

              <div className="flex flex-col gap-2">
                <span id="task-proof-label" className="text-sm font-medium text-foreground">
                  Proof
                </span>
                <p id="task-proof-hint" className="-mt-1 text-xs text-muted-foreground">
                  A screenshot or PDF that clearly shows the task completed.
                </p>
                <FileDropzone
                  id="task-proof"
                  value={file}
                  onChange={(f) => {
                    setFile(f);
                    if (f) setError(null);
                  }}
                  label="Upload proof"
                  hint="PNG, JPG, WEBP or PDF, up to 5 MB"
                  maxSizeMB={5}
                  invalid={Boolean(error)}
                  describedBy={["task-proof-label", "task-proof-hint", error ? "task-proof-error" : null].filter(Boolean).join(" ")}
                />
                {error && (
                  <p id="task-proof-error" role="alert" className="text-xs text-danger">
                    {error}
                  </p>
                )}
              </div>
            </DialogBody>

            <FormAlert message={formError} className="mx-6 mb-4" />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="min-w-36">
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Submitting…
                  </>
                ) : (
                  "Submit proof"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
