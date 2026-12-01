"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createManualDeposit, voidDeposit } from "@/app/actions/admin";

export type DepositRow = {
  id: string;
  memberName: string;
  memberEmail: string;
  gateway: string;
  currency: string;
  amount: number;
  status: string;
  createdAt: string;
};

export type MethodOption = { id: string; name: string; currency: string };

const STATUS_STYLE: Record<string, string> = {
  APPROVED: "border-primary/30 bg-primary/10 text-primary",
  PENDING: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  REJECTED: "border-danger/30 bg-danger/10 text-danger",
};

export function DepositsManager({ rows, methods }: { rows: DepositRow[]; methods: MethodOption[] }) {
  const router = useRouter();
  const [adding, setAdding] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [confirm, setConfirm] = React.useState<string | null>(null);

  const remove = async (row: DepositRow) => {
    setBusy(row.id);
    try {
      const result = await voidDeposit(row.id);
      if (!result.ok) {
        toast.error("Couldn't void the deposit", { description: result.error });
        return;
      }
      setConfirm(null);
      toast.success("Deposit voided", { description: `PKR ${formatAmount(row.amount)} removed from the wallet.` });
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="deposits-heading" className="rounded-xl border border-border bg-card/40 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="deposits-heading" className="text-base font-semibold text-foreground">
            Deposits
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Record a payment received outside the member form, or reverse one that was credited by mistake.
          </p>
        </div>
        <Button type="button" onClick={() => setAdding(true)}>
          <Plus />
          Add deposit
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="mt-5 rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          No deposits yet. Use “Add deposit” when money arrives another way.
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="pb-2 font-medium">Member</th>
                <th className="pb-2 font-medium">Method</th>
                <th className="pb-2 text-right font-medium">Amount</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 text-right font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border/60 last:border-0">
                  <td className="py-3 pr-4">
                    <p className="font-medium text-foreground">{row.memberName}</p>
                    <p className="truncate text-xs text-muted-foreground">{row.memberEmail}</p>
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground">{row.gateway}</td>
                  <td className="whitespace-nowrap py-3 pr-4 text-right font-semibold tabular-nums text-foreground">
                    {row.currency} {formatAmount(row.amount)}
                  </td>
                  <td className="py-3 pr-4">
                    <span className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", STATUS_STYLE[row.status] ?? "")}>
                      {row.status === "APPROVED" ? "Approved" : row.status === "PENDING" ? "Pending" : "Rejected"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4 text-xs text-muted-foreground">
                    {new Date(row.createdAt).toLocaleDateString("en-GB")}
                  </td>
                  <td className="py-3 text-right">
                    {row.status === "APPROVED" ? (
                      confirm === row.id ? (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="destructive" onClick={() => void remove(row)} disabled={busy === row.id}>
                            {busy === row.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
                            Confirm
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirm(null)} disabled={busy === row.id}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button size="sm" variant="ghost" onClick={() => setConfirm(row.id)}>
                          <Trash2 className="text-danger" />
                          Void
                        </Button>
                      )
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AddDepositDialog open={adding} onOpenChange={setAdding} methods={methods} />
    </section>
  );
}

function AddDepositDialog({
  open,
  onOpenChange,
  methods,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  methods: MethodOption[];
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [gateway, setGateway] = React.useState(methods[0]?.name ?? "");
  const [amount, setAmount] = React.useState("");
  const [txRef, setTxRef] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setEmail("");
      setGateway(methods[0]?.name ?? "");
      setAmount("");
      setTxRef("");
      setError(null);
    }
  }, [open, methods]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await createManualDeposit({ email, gateway, amount: Number(amount), txRef });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
      toast.success("Deposit added", { description: "The wallet was credited and membership applied if eligible." });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const selected = methods.find((method) => method.name === gateway);

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Add a deposit</DialogTitle>
            <DialogDescription>
              For money received outside the member form. It is approved immediately: the wallet is credited, and the
              membership is activated if the balance covers it.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-foreground">Member email</span>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="member@example.com"
                required
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-foreground">Method</span>
              <Select value={gateway} onValueChange={setGateway}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a method" />
                </SelectTrigger>
                <SelectContent>
                  {methods.map((method) => (
                    <SelectItem key={method.id} value={method.name}>
                      {method.name} · {method.currency}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-foreground">Amount received</span>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={selected ? `e.g. ${selected.currency === "PKR" ? "1000" : "800"}` : "1000"}
                  required
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-foreground">Transaction ID (optional)</span>
                <Input
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="Generated if empty"
                  className="font-mono"
                />
              </label>
            </div>

            {selected && selected.currency !== "PKR" ? (
              <p className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
                {selected.currency} deposits activate membership directly and are not added to the PKR wallet.
              </p>
            ) : null}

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
                  Adding…
                </>
              ) : (
                "Add deposit"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
