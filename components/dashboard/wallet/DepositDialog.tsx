"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, Copy, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatAmount, todayIso } from "@/lib/format";
import { uploadReceipt } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FileDropzone } from "@/components/dashboard/FileDropzone";
import { FormField, describedBy } from "@/components/dashboard/FormField";
import { GatewayMark } from "@/components/payments/GatewayMark";
import type { DepositMethodView } from "@/lib/payments";
import { type Transaction } from "@/lib/mock/wallet";

type Errors = Partial<Record<"gateway" | "amount" | "txId" | "receipt", string>>;

export function DepositDialog({
  open,
  onOpenChange,
  onSubmitted,
  methods,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted: (tx: Transaction) => void;
  methods: DepositMethodView[];
}) {
  const gateways = methods;
  const [gatewayId, setGatewayId] = React.useState<string | null>(null);
  const [amount, setAmount] = React.useState("");
  const [txId, setTxId] = React.useState("");
  const [receipt, setReceipt] = React.useState<File | null>(null);
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);
  // FIX: server errors stay on the form instead of only flashing in a toast.
  const [formError, setFormError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const gateway = gateways.find((g) => g.id === gatewayId) ?? null;

  const reset = () => {
    setFormError(null);
    setGatewayId(null);
    setAmount("");
    setTxId("");
    setReceipt(null);
    setErrors({});
    setSubmitting(false);
  };

  const pickGateway = (id: string) => {
    setGatewayId(id);
    const g = gateways.find((x) => x.id === id)!;
    setAmount(String(g.membershipPrice));
    // The other fields only appear once a gateway is picked, so start them clean.
    setErrors({});
  };

  const copyPayTo = async () => {
    if (!gateway) return;
    try {
      await navigator.clipboard.writeText(gateway?.account ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy", { description: gateway?.account ?? "" });
    }
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (!gateway) next.gateway = "Choose how you paid.";
    const value = Number(amount);
    if (!amount) next.amount = "Enter the amount you sent.";
    else if (!Number.isFinite(value) || value <= 0) next.amount = "Enter an amount above zero.";
    if (!txId.trim()) next.txId = "Enter the transaction ID from your payment.";
    // Crypto transaction hashes run to 64 characters; the server accepts up to 64.
    else if (!/^[A-Za-z0-9-]{6,64}$/.test(txId.trim())) next.txId = "Use 6–64 letters, numbers or dashes.";
    if (!receipt) next.receipt = "Attach a screenshot or PDF of the receipt.";
    return next;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0 || !gateway) {
      const first = Object.keys(next)[0];
      document.getElementById(`deposit-${first}`)?.focus();
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      if (!receipt) return;

      const uploaded = await uploadReceipt(receipt);
      if (!uploaded.ok) {
        toast.error("Receipt upload failed", { description: uploaded.error });
        setFormError(`Receipt upload failed: ${uploaded.error}`);
        return;
      }

      const response = await fetch("/api/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gateway: gateway.name,
          amount: Number(amount),
          txRef: txId.trim().toUpperCase(),
          receiptUrl: uploaded.url,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        toast.error("Couldn't submit your deposit", { description: payload.error ?? "Please try again." });
        setFormError(payload.error ?? "We couldn't submit your deposit. Please try again.");
        return;
      }

      // Ledger is kept in PKR; convert using the membership price ratio.
      const pkr = Math.round(Number(amount) * (1000 / gateway.membershipPrice));
      onSubmitted({
        id: `t-${Date.now()}`,
        date: todayIso(),
        category: "deposit",
        label: `Deposit · ${gateway.name}`,
        amount: pkr,
        status: "pending",
        reference: txId.trim().toUpperCase(),
      });
      toast.success("Deposit submitted", {
        description: "We'll verify your receipt and credit your wallet, usually within a few hours.",
      });
      onOpenChange(false);
      reset();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (submitting) return;
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent className="max-w-xl">
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Deposit funds</DialogTitle>
            <DialogDescription>Send the payment first, then tell us the transaction ID and attach the receipt.</DialogDescription>
          </DialogHeader>

          <DialogBody className="flex flex-col gap-6">
            {/* Gateway */}
            <fieldset aria-describedby={errors.gateway ? "deposit-gateway-error" : undefined}>
              <legend className="mb-3 text-sm font-medium text-foreground">Payment method</legend>
              <div className="grid grid-cols-2 gap-3">
                {gateways.map((g, i) => {
                  const checked = gatewayId === g.id;
                  return (
                    <label
                      key={g.id}
                      className={cn(
                        "relative flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors duration-150",
                        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                        checked
                          ? "border-primary bg-primary/[0.07]"
                          : errors.gateway
                            ? "border-destructive/60 hover:border-primary/40"
                            : "border-border bg-background hover:border-primary/40",
                      )}
                    >
                      <input
                        type="radio"
                        name="gateway"
                        id={i === 0 ? "deposit-gateway" : undefined}
                        value={g.id}
                        checked={checked}
                        onChange={() => pickGateway(g.id)}
                        aria-label={`${g.name}, ${g.region}, pays in ${g.currency}`}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-md border bg-card transition-colors",
                          checked ? "border-primary/50" : "border-border",
                        )}
                      >
                        <GatewayMark id={g.id} size={20} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">{g.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {g.region} · {g.currency}
                        </span>
                      </span>
                      {checked && <Check aria-hidden className="absolute right-2.5 top-2.5 size-3.5 text-primary" />}
                    </label>
                  );
                })}
              </div>
              {errors.gateway && (
                <p id="deposit-gateway-error" role="alert" className="mt-2 text-xs text-danger">
                  {errors.gateway}
                </p>
              )}
            </fieldset>

            {gateway && (
              <>
                {/* Pay to */}
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card/60 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Send to · {gateway.accountLabel}</p>
                    {gateway.accountName ? (
                      <p className="mt-1 truncate text-sm text-foreground">
                        <span className="text-muted-foreground">Account name: </span>
                        {gateway.accountName}
                      </p>
                    ) : null}
                    {gateway.account ? (
                      <p className="mt-1 truncate font-mono text-sm text-foreground">{gateway.account}</p>
                    ) : (
                      <p className="mt-1 text-sm text-amber-200">Not set up yet. Contact support before sending money.</p>
                    )}
                  </div>
                  <Button type="button" variant="ghost" size="sm" className="h-9 shrink-0" onClick={copyPayTo}>
                    {copied ? <Check className="text-primary" /> : <Copy />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    id="deposit-amount"
                    label="Amount sent"
                    error={errors.amount}
                    hint={`Membership: ${gateway.currency} ${formatAmount(gateway.membershipPrice)}`}
                  >
                    <div className="relative">
                      <Input
                        id="deposit-amount"
                        inputMode="decimal"
                        type="number"
                        min={0}
                        value={amount}
                        onChange={(e) => {
                          setAmount(e.target.value);
                          if (errors.amount) setErrors((x) => ({ ...x, amount: undefined }));
                        }}
                        aria-invalid={Boolean(errors.amount) || undefined}
                        aria-describedby={describedBy("deposit-amount", errors.amount, true)}
                        className="pr-16 tabular-nums"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-muted-foreground">
                        {gateway.currency}
                      </span>
                    </div>
                  </FormField>

                  <FormField id="deposit-txId" label="Transaction ID" error={errors.txId} hint={gateway.txIdHint}>
                    <Input
                      id="deposit-txId"
                      value={txId}
                      onChange={(e) => {
                        setTxId(e.target.value);
                        if (errors.txId) setErrors((x) => ({ ...x, txId: undefined }));
                      }}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="e.g. 48211903"
                      aria-invalid={Boolean(errors.txId) || undefined}
                      aria-describedby={describedBy("deposit-txId", errors.txId, true)}
                      className="font-mono"
                    />
                  </FormField>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-foreground" id="deposit-receipt-label">
                    Payment receipt
                  </span>
                  <FileDropzone
                    id="deposit-receipt"
                    value={receipt}
                    onChange={(f) => {
                      setReceipt(f);
                      if (f) setErrors((e) => ({ ...e, receipt: undefined }));
                    }}
                    label="Upload receipt"
                    invalid={Boolean(errors.receipt)}
                    describedBy={["deposit-receipt-label", errors.receipt ? "deposit-receipt-error" : null].filter(Boolean).join(" ")}
                  />
                  {errors.receipt && (
                    <p id="deposit-receipt-error" role="alert" className="text-xs text-danger">
                      {errors.receipt}
                    </p>
                  )}
                </div>
              </>
            )}
          </DialogBody>

          <FormAlert message={formError} className="mx-6 mb-4" />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !gateway?.account} className="min-w-36">
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" />
                  Submitting…
                </>
              ) : (
                "Submit deposit"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
