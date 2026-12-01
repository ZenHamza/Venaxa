"use client";

import * as React from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { GatewayMark } from "@/components/payments/GatewayMark";
import {
  createPaymentMethod,
  deletePaymentMethod,
  setPaymentMethodEnabled,
  updatePaymentMethod,
} from "@/app/actions/payments";

export type AdminPaymentMethod = {
  id: string;
  name: string;
  region: string;
  currency: string;
  price: number;
  accountLabel: string;
  accountName: string;
  accountValue: string;
  txIdHint: string | null;
  isEnabled: boolean;
  depositCount: number;
};

const EMPTY: Omit<AdminPaymentMethod, "id" | "depositCount"> = {
  name: "",
  region: "Pakistan",
  currency: "PKR",
  price: 1000,
  accountLabel: "",
  accountName: "",
  accountValue: "",
  txIdHint: "",
  isEnabled: true,
};

export function PaymentMethodsManager({ initial }: { initial: AdminPaymentMethod[] }) {
  const [methods, setMethods] = React.useState(initial);
  const [editing, setEditing] = React.useState<AdminPaymentMethod | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const live = methods.filter((method) => method.isEnabled).length;

  const toggle = async (method: AdminPaymentMethod, enabled: boolean) => {
    setBusyId(method.id);
    setMethods((prev) => prev.map((m) => (m.id === method.id ? { ...m, isEnabled: enabled } : m)));
    try {
      const result = await setPaymentMethodEnabled(method.id, enabled);
      if (!result.ok) {
        setMethods((prev) => prev.map((m) => (m.id === method.id ? { ...m, isEnabled: !enabled } : m)));
        toast.error("Couldn't update the method", { description: result.error });
      }
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (method: AdminPaymentMethod) => {
    setBusyId(method.id);
    try {
      const result = await deletePaymentMethod(method.id);
      if (!result.ok) {
        toast.error("Couldn't delete the method", { description: result.error });
        return;
      }
      setMethods((prev) => prev.filter((m) => m.id !== method.id));
      setEditing(null);
      toast.success(`${method.name} deleted`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="deposit-methods-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="deposit-methods-heading" className="text-base font-semibold text-foreground">
            Deposit methods
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Exactly what members see on the deposit page. Turn one off to hide it instantly.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-xs tabular-nums text-muted-foreground">
            <span className="font-semibold text-primary">{live}</span> of {methods.length} live
          </p>
          <Button type="button" size="sm" className="h-10" onClick={() => setCreating(true)}>
            <Plus />
            Add method
          </Button>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {methods.map((method) => (
          <li
            key={method.id}
            className={cn(
              "group flex items-center gap-3 rounded-xl border p-4 transition-colors duration-200",
              method.isEnabled
                ? "border-primary/25 bg-[linear-gradient(180deg,rgba(198,244,50,0.06)_0%,#141416_70%)]"
                : "border-border bg-card/40",
            )}
          >
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-lg border bg-background",
                method.isEnabled ? "border-primary/25" : "border-border",
              )}
            >
              <GatewayMark id={method.id} size={22} muted={!method.isEnabled} />
            </span>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setEditing(method)}
                className="block max-w-full truncate text-left text-sm font-semibold text-foreground hover:text-primary"
                title={`Edit ${method.name}`}
              >
                {method.name}
              </button>
              <p className="truncate text-xs text-muted-foreground">
                {method.region} · {method.currency} {formatAmount(method.price)}
              </p>
              <p
                className={cn(
                  "truncate text-[11px]",
                  method.accountValue ? "text-muted-foreground" : "text-amber-300",
                )}
                title={method.accountValue || "No receiving account set"}
              >
                {method.accountName ? `${method.accountName} · ` : ""}
                {method.accountValue || "No account set"}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-center gap-1">
              <Switch
                checked={method.isEnabled}
                onCheckedChange={(value) => void toggle(method, value)}
                disabled={busyId === method.id}
                aria-label={`${method.isEnabled ? "Disable" : "Enable"} ${method.name}`}
              />
              <button
                type="button"
                onClick={() => setEditing(method)}
                aria-label={`Edit ${method.name}`}
                className="grid size-7 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Pencil className="size-3.5" />
              </button>
            </div>
          </li>
        ))}

        <li>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex h-full min-h-[92px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/20 p-4 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <Plus className="size-5" />
            Add method
          </button>
        </li>
      </ul>

      <MethodDialog
        open={creating}
        onOpenChange={setCreating}
        title="Add a deposit method"
        initial={EMPTY}
        onSaved={(saved) => setMethods((prev) => [...prev, saved])}
      />
      <MethodDialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        title={`Edit ${editing?.name ?? "method"}`}
        initial={editing ?? EMPTY}
        existingId={editing?.id}
        onDelete={editing ? () => void remove(editing) : undefined}
        deleting={Boolean(editing && busyId === editing.id)}
        onSaved={(saved) => {
          setMethods((prev) => prev.map((m) => (m.id === saved.id ? saved : m)));
          setEditing(null);
        }}
      />
    </section>
  );
}

function MethodDialog({
  open,
  onOpenChange,
  title,
  initial,
  existingId,
  onDelete,
  deleting,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initial: Omit<AdminPaymentMethod, "id" | "depositCount"> & Partial<Pick<AdminPaymentMethod, "id" | "depositCount">>;
  existingId?: string;
  onDelete?: () => void;
  deleting?: boolean;
  onSaved: (method: AdminPaymentMethod) => void;
}) {
  const [form, setForm] = React.useState(initial);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [confirm, setConfirm] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setForm(initial);
      setError(null);
      setConfirm(false);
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
        name: form.name,
        region: form.region,
        currency: form.currency,
        price: form.price,
        accountLabel: form.accountLabel,
        accountName: form.accountName,
        accountValue: form.accountValue,
        txIdHint: form.txIdHint ?? "",
        isEnabled: form.isEnabled,
      };

      const result = existingId
        ? await updatePaymentMethod({ ...payload, id: existingId })
        : await createPaymentMethod(payload);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      onSaved({
        ...form,
        id: result.id ?? existingId ?? form.name.toLowerCase(),
        depositCount: form.depositCount ?? 0,
      });
      onOpenChange(false);
      toast.success(existingId ? "Method updated" : "Method added");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>Members copy this account on the deposit page, then submit the transaction ID.</DialogDescription>
          </DialogHeader>

          <DialogBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="JazzCash" required />
            </Field>
            <Field label="Region">
              <Input value={form.region} onChange={(e) => set("region", e.target.value)} placeholder="Pakistan" required />
            </Field>
            <Field label="Currency">
              <Input
                value={form.currency}
                onChange={(e) => set("currency", e.target.value.toUpperCase())}
                placeholder="PKR"
                maxLength={5}
                required
              />
            </Field>
            <Field label="Membership price">
              <Input
                type="number"
                inputMode="decimal"
                value={String(form.price)}
                onChange={(e) => set("price", Number(e.target.value))}
                min={1}
                required
              />
            </Field>
            <Field label="Account field label">
              <Input
                value={form.accountLabel}
                onChange={(e) => set("accountLabel", e.target.value)}
                placeholder="JazzCash account"
                required
              />
            </Field>
            <Field label="Account owner name" hint="The name members should see on the account.">
              <Input
                value={form.accountName}
                onChange={(e) => set("accountName", e.target.value)}
                placeholder="Venaxa Technologies (Pvt) Ltd"
              />
            </Field>
            <Field label="Receiving account">
              <Input
                value={form.accountValue}
                onChange={(e) => set("accountValue", e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="font-mono"
              />
            </Field>
            <Field label="Transaction ID hint" hint="Shown under the ID field.">
              <Input
                value={form.txIdHint ?? ""}
                onChange={(e) => set("txIdHint", e.target.value)}
                placeholder="11-digit TID from the SMS"
              />
            </Field>
            <div className="flex items-end pb-1 sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-3 text-sm text-foreground">
                <Switch checked={form.isEnabled} onCheckedChange={(v) => set("isEnabled", v)} />
                Visible to members
              </label>
            </div>

            {error ? (
              <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">
                {error}
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter className="sm:justify-between">
            {onDelete ? (
              confirm ? (
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" variant="destructive" onClick={onDelete} disabled={deleting}>
                    {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
                    Confirm delete
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setConfirm(false)} disabled={deleting}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button type="button" size="sm" variant="ghost" onClick={() => setConfirm(true)} className="text-danger">
                  <Trash2 />
                  Delete method
                </Button>
              )
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Saving…
                  </>
                ) : existingId ? (
                  "Save changes"
                ) : (
                  "Add method"
                )}
              </Button>
            </div>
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
