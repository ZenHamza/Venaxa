"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, CheckCheck, Inbox, X } from "lucide-react";

import { formatAmount } from "@/lib/format";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { minutesAgoLabel, type PendingDeposit } from "@/lib/mock/admin";
import { approveDeposit, rejectDeposit } from "@/app/actions/admin";

export function PendingDeposits({ initial }: { initial: PendingDeposit[] }) {
  const [rows, setRows] = React.useState(initial);
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());

  const allChecked = rows.length > 0 && selected.size === rows.length;
  const someChecked = selected.size > 0 && !allChecked;

  // Resolve against the database, then drop the rows locally.
  const resolve = async (ids: string[], decision: "approved" | "rejected") => {
    const results = await Promise.all(
      ids.map((id) => (decision === "approved" ? approveDeposit(id) : rejectDeposit(id))),
    );

    const failure = results.find((result) => !result.ok);
    if (failure && !failure.ok) {
      toast.error("Couldn't update the deposit", { description: failure.error });
      return;
    }

    const removed = rows.filter((r) => ids.includes(r.id));
    setRows((prev) => prev.filter((r) => !ids.includes(r.id)));
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });

    const who = removed.length === 1 ? removed[0].name : `${removed.length} deposits`;
    toast[decision === "approved" ? "success" : "message"](
      decision === "approved" ? `Approved ${who}` : `Rejected ${who}`,
      {
        description:
          decision === "approved"
            ? "Account activated and affiliate payouts queued."
            : "The member will be asked to upload a new receipt.",
      },
    );
  };

  return (
    <section aria-labelledby="pending-heading" className="overflow-hidden rounded-xl border border-border bg-card/40">
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 id="pending-heading" className="text-base font-semibold text-foreground">
            Pending Deposits
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.length === 0 ? "All caught up." : `${rows.length} waiting · oldest ${minutesAgoLabel(Math.max(...rows.map((r) => r.minutesAgo)))}`}
          </p>
        </div>
        {selected.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs tabular-nums text-muted-foreground">{selected.size} selected</span>
            <Button size="sm" variant="outline" className="h-9" onClick={() => resolve([...selected], "rejected")}>
              <X />
              Reject
            </Button>
            <Button size="sm" className="h-9" onClick={() => resolve([...selected], "approved")}>
              <CheckCheck />
              Approve selected
            </Button>
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        // FIX: shared empty state with a next step.
        <EmptyState
          className="border-t border-border"
          icon={<Inbox />}
          title="No deposits waiting for review"
          description="New receipts land here the moment a member submits one."
          action={
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/customers">View customers</Link>
            </Button>
          }
        />
      ) : (
        <Table className="min-w-[860px]">
          <TableHeader>
            <tr>
              <TableHead className="h-10 w-10">
                <Checkbox
                  checked={allChecked ? true : someChecked ? "indeterminate" : false}
                  onCheckedChange={(v) => setSelected(v ? new Set(rows.map((r) => r.id)) : new Set())}
                  aria-label="Select all pending deposits"
                />
              </TableHead>
              <TableHead className="h-10">Member</TableHead>
              <TableHead className="h-10">Gateway</TableHead>
              <TableHead className="h-10 text-right">Amount</TableHead>
              <TableHead className="h-10">Transaction ID</TableHead>
              <TableHead className="h-10">Submitted</TableHead>
              <TableHead className="h-10 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id} data-state={selected.has(r.id) ? "selected" : undefined} className="data-[state=selected]:bg-primary/[0.04]">
                <TableCell className="py-3">
                  <Checkbox
                    checked={selected.has(r.id)}
                    onCheckedChange={(v) =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (v) next.add(r.id);
                        else next.delete(r.id);
                        return next;
                      })
                    }
                    aria-label={`Select deposit from ${r.name}`}
                  />
                </TableCell>
                <TableCell className="py-3">
                  <p className="whitespace-nowrap font-medium text-foreground">{r.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{r.userId}</p>
                </TableCell>
                <TableCell className="whitespace-nowrap py-3 text-muted-foreground">{r.gateway}</TableCell>
                <TableCell className="whitespace-nowrap py-3 text-right font-semibold tabular-nums text-foreground">
                  <span className="mr-1 text-xs font-medium text-muted-foreground">{r.currency}</span>
                  {formatAmount(r.amount)}
                </TableCell>
                <TableCell className="py-3 font-mono text-xs text-muted-foreground">{r.txId}</TableCell>
                <TableCell className="whitespace-nowrap py-3 text-xs tabular-nums text-muted-foreground">
                  {minutesAgoLabel(r.minutesAgo)}
                </TableCell>
                <TableCell className="py-2">
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 border-destructive/40 text-danger hover:border-destructive hover:bg-destructive/10 hover:text-danger"
                      onClick={() => resolve([r.id], "rejected")}
                      aria-label={`Reject deposit from ${r.name}`}
                    >
                      <X />
                      Reject
                    </Button>
                    <Button size="sm" className="h-9" onClick={() => resolve([r.id], "approved")} aria-label={`Approve deposit from ${r.name}`}>
                      <Check />
                      Approve
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
