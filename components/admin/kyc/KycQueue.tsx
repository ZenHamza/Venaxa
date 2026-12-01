"use client";

import * as React from "react";
import { BadgeCheck, Check, ExternalLink, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { approveKyc, rejectKyc } from "@/app/actions/admin";

export type KycRow = {
  id: string;
  name: string;
  email: string;
  documentType: string;
  documentNumber: string;
  dateOfBirth: string;
  frontUrl: string;
  backUrl: string | null;
  selfieUrl: string;
  status: "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";
  note: string | null;
  submittedAt: string;
};

const STATUS_STYLE: Record<KycRow["status"], { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "border-amber-400/30 bg-amber-400/10 text-amber-200" },
  APPROVED: { label: "Approved", className: "border-primary/30 bg-primary/10 text-primary" },
  REJECTED: { label: "Rejected", className: "border-danger/30 bg-danger/10 text-danger" },
  NOT_SUBMITTED: { label: "Not submitted", className: "border-border bg-card text-muted-foreground" },
};

export function KycQueue({ rows }: { rows: KycRow[] }) {
  const [items, setItems] = React.useState(rows);
  const [rejecting, setRejecting] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState<string | null>(null);

  const approve = async (id: string) => {
    setBusy(id);
    try {
      const result = await approveKyc(id);
      if (!result.ok) {
        toast.error("Couldn't approve", { description: result.error });
        return;
      }
      setItems((prev) => prev.map((row) => (row.id === id ? { ...row, status: "APPROVED", note: null } : row)));
      toast.success("Identity approved");
    } finally {
      setBusy(null);
    }
  };

  const reject = async (id: string) => {
    setBusy(id);
    try {
      const result = await rejectKyc({ submissionId: id, note });
      if (!result.ok) {
        toast.error("Couldn't reject", { description: result.error });
        return;
      }
      setItems((prev) => prev.map((row) => (row.id === id ? { ...row, status: "REJECTED", note } : row)));
      setRejecting(null);
      setNote("");
      toast.success("Submission rejected");
    } finally {
      setBusy(null);
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<BadgeCheck />}
        title="No identity checks yet"
        description="Submissions from the member dashboard land here for review."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((row) => {
        const style = STATUS_STYLE[row.status];
        return (
          <li key={row.id} className="rounded-xl border border-border bg-card/40 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{row.name}</p>
                <p className="truncate text-xs text-muted-foreground">{row.email}</p>
              </div>
              <span className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", style.className)}>
                {style.label}
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-muted-foreground">Document</dt>
                <dd className="text-foreground">{row.documentType}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Number</dt>
                <dd className="font-mono text-foreground">{row.documentNumber}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Date of birth</dt>
                <dd className="text-foreground">{row.dateOfBirth}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Submitted</dt>
                <dd className="text-foreground">{new Date(row.submittedAt).toLocaleDateString("en-GB")}</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap gap-2">
              <DocLink href={row.frontUrl} label="Front" />
              {row.backUrl ? <DocLink href={row.backUrl} label="Back" /> : null}
              <DocLink href={row.selfieUrl} label="Selfie" />
            </div>

            {row.note ? (
              <p className="mt-3 rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
                Reviewer note: {row.note}
              </p>
            ) : null}

            {row.status === "PENDING" || row.status === "REJECTED" ? (
              <div className="mt-4 flex flex-col gap-3">
                {rejecting === row.id ? (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="What should the member fix?"
                      aria-label="Rejection reason"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" variant="destructive" onClick={() => reject(row.id)} disabled={busy === row.id}>
                        {busy === row.id ? <Loader2 className="animate-spin" /> : <X />}
                        Confirm reject
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setRejecting(null)} disabled={busy === row.id}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => approve(row.id)} disabled={busy === row.id}>
                      {busy === row.id ? <Loader2 className="animate-spin" /> : <Check />}
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setRejecting(row.id);
                        setNote("");
                      }}
                      disabled={busy === row.id}
                    >
                      <X />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

function DocLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="tap-target inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40"
    >
      <ExternalLink aria-hidden className="size-3" />
      {label}
    </a>
  );
}
