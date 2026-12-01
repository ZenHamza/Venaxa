"use client";

import * as React from "react";
import { Banknote, Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { approveWithdrawal, rejectWithdrawal } from "@/app/actions/admin";

export type WithdrawalRow = {
  id: string;
  name: string;
  email: string;
  method: string;
  accountName: string;
  accountNo: string;
  amount: number;
  status: "PENDING" | "COMPLETED" | "REJECTED";
  createdAt: string;
};

const STATUS_STYLE: Record<WithdrawalRow["status"], string> = {
  PENDING: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  COMPLETED: "border-primary/30 bg-primary/10 text-primary",
  REJECTED: "border-danger/30 bg-danger/10 text-danger",
};

export function WithdrawalQueue({ rows }: { rows: WithdrawalRow[] }) {
  const [items, setItems] = React.useState(rows);
  const [busy, setBusy] = React.useState<string | null>(null);

  const approve = async (id: string) => {
    setBusy(id);
    try {
      const result = await approveWithdrawal(id);
      if (!result.ok) {
        toast.error("Couldn't approve", { description: result.error });
        return;
      }
      setItems((prev) => prev.map((row) => (row.id === id ? { ...row, status: "COMPLETED" } : row)));
      toast.success("Withdrawal marked as paid");
    } finally {
      setBusy(null);
    }
  };

  const reject = async (id: string) => {
    setBusy(id);
    try {
      const result = await rejectWithdrawal({ withdrawalId: id });
      if (!result.ok) {
        toast.error("Couldn't reject", { description: result.error });
        return;
      }
      setItems((prev) => prev.map((row) => (row.id === id ? { ...row, status: "REJECTED" } : row)));
      toast.success("Withdrawal rejected and the balance refunded");
    } finally {
      setBusy(null);
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Banknote />}
        title="No withdrawal requests yet"
        description="Requests appear here the moment a verified member asks for a payout."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((row) => (
        <li key={row.id} className="rounded-xl border border-border bg-card/40 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{row.name}</p>
              <p className="truncate text-xs text-muted-foreground">{row.email}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold tabular-nums text-foreground">PKR {formatAmount(row.amount)}</span>
              <span className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", STATUS_STYLE[row.status])}>
                {row.status === "PENDING" ? "Pending" : row.status === "COMPLETED" ? "Paid" : "Rejected"}
              </span>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">Method</dt>
              <dd className="text-foreground">{row.method}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Account name</dt>
              <dd className="text-foreground">{row.accountName || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Account number</dt>
              <dd className="font-mono text-foreground">{row.accountNo}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Requested</dt>
              <dd className="text-foreground">{new Date(row.createdAt).toLocaleDateString("en-GB")}</dd>
            </div>
          </dl>

          {row.status === "PENDING" ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => approve(row.id)} disabled={busy === row.id}>
                {busy === row.id ? <Loader2 className="animate-spin" /> : <Check />}
                Mark as paid
              </Button>
              <Button size="sm" variant="outline" onClick={() => reject(row.id)} disabled={busy === row.id}>
                <X />
                Reject and refund
              </Button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
