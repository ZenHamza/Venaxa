"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, CheckCircle2, Copy, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { uploadReceipt } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input } from "@/components/ui/input";
import { FileDropzone } from "@/components/dashboard/FileDropzone";
import { FormField, describedBy } from "@/components/dashboard/FormField";
import { GatewayMark } from "@/components/payments/GatewayMark";
import type { DepositMethodView } from "@/lib/payments";

type Errors = Partial<Record<"amount" | "txId" | "receipt", string>>;

export function ActivationForm({ methods }: { methods: DepositMethodView[] }) {
  const gateways = methods;
  const [gatewayId, setGatewayId] = React.useState(gateways[0]?.id ?? "");
  const gateway = gateways.find((g) => g.id === gatewayId) ?? gateways[0] ?? null;
  const [amount, setAmount] = React.useState(gateways[0] ? String(gateways[0].membershipPrice) : "");
  const [txId, setTxId] = React.useState("");
  const [receipt, setReceipt] = React.useState<File | null>(null);
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);
  // FIX: server errors stay on the form instead of only flashing in a toast.
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const pick = (id: string) => {
    setGatewayId(id);
    setAmount(String(gateways.find((g) => g.id === id)!.membershipPrice));
    setErrors((e) => ({ ...e, amount: undefined }));
  };

  const copyPayTo = async () => {
    try {
      await navigator.clipboard.writeText(gateway?.account ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy", { description: gateway?.account ?? "" });
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!gateway) return;
    const next: Errors = {};
    const value = Number(amount);
    if (!amount) next.amount = "Enter the amount you sent.";
    else if (!Number.isFinite(value) || value < gateway.membershipPrice)
      next.amount = `Membership is ${gateway.currency} ${formatAmount(gateway.membershipPrice)}. Send at least that much.`;
    if (!txId.trim()) next.txId = "Enter the transaction ID from your payment.";
    // Crypto transaction hashes run to 64 characters; the server accepts up to 64.
    else if (!/^[A-Za-z0-9-]{6,64}$/.test(txId.trim())) next.txId = "Use 6–64 letters, numbers or dashes.";
    if (!receipt) next.receipt = "Attach a screenshot or PDF of the receipt.";
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(`activate-${Object.keys(next)[0]}`)?.focus();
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
        toast.error("Couldn't submit your payment", { description: payload.error ?? "Please try again." });
        setFormError(payload.error ?? "We couldn't submit your payment. Please try again.");
        return;
      }

      setSubmittedRef(txId.trim().toUpperCase());
    } finally {
      setSubmitting(false);
    }
  };

  if (!gateway) {
    return (
      <div className="rounded-xl border border-border bg-card/50 px-6 py-10 text-center">
        <p className="text-sm font-medium text-foreground">No payment method is available right now</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Please contact support and we&apos;ll finish activating your account manually.
        </p>
      </div>
    );
  }

  if (submittedRef) {
    return (
      <div role="status" className="flex flex-col items-center rounded-xl border border-primary/30 bg-card/50 px-6 py-12 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-primary/15 text-primary shadow-glow">
          <CheckCircle2 className="size-7" />
        </span>
        <h2 className="mt-5 text-xl font-semibold text-foreground">Submitted for verification</h2>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Our team is checking your {gateway.name} payment of {gateway.currency} {formatAmount(Number(amount))}. We&rsquo;ll activate your
          account as soon as it&rsquo;s confirmed.
        </p>
        <p className="mt-4 rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
          Reference {submittedRef}
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-7">
      <fieldset>
        <legend className="mb-3 text-sm font-medium text-foreground">1. Choose how you&rsquo;ll pay</legend>
        <div className="grid grid-cols-2 gap-3">
          {gateways.map((g) => {
            const checked = g.id === gatewayId;
            return (
              <label
                key={g.id}
                className={cn(
                  "relative flex cursor-pointer flex-col gap-3 rounded-xl border p-4 transition-[border-color,background-color,transform] duration-150 hover:-translate-y-0.5",
                  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  checked ? "border-primary bg-primary/[0.06]" : "border-border bg-card/40 hover:border-primary/40",
                )}
              >
                <input
                  type="radio"
                  name="gateway"
                  value={g.id}
                  checked={checked}
                  onChange={() => pick(g.id)}
                  aria-label={`${g.name}, ${g.region}, ${g.currency} ${formatAmount(g.membershipPrice)}`}
                  className="sr-only"
                />
                <span className="grid size-11 place-items-center rounded-lg border border-border bg-background">
                  <GatewayMark id={g.id} size={24} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-foreground">{g.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {g.region} · {g.currency} {formatAmount(g.membershipPrice)}
                  </span>
                </span>
                {checked && (
                  <span className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium text-foreground">2. Send the payment</p>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/60 px-4 py-4">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{gateway.accountLabel}</p>
            {gateway.accountName ? (
              <p className="mt-1 truncate text-sm text-foreground">
                <span className="text-muted-foreground">Account name: </span>
                {gateway.accountName}
              </p>
            ) : null}
            {gateway.account ? (
              <p className="mt-1 truncate font-mono text-sm text-foreground">{gateway.account}</p>
            ) : (
              <p className="mt-1 text-sm text-amber-200">
                Not set up yet. Contact support before sending money.
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 shrink-0"
            onClick={copyPayTo}
            disabled={!gateway.account}
          >
            {copied ? <Check className="text-primary" /> : <Copy />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <p className="text-sm font-medium text-foreground">3. Confirm your payment</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="activate-amount" label="Amount sent" error={errors.amount}>
            <div className="relative">
              <Input
                id="activate-amount"
                type="number"
                inputMode="decimal"
                min={gateway.membershipPrice}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount) setErrors((x) => ({ ...x, amount: undefined }));
                }}
                aria-invalid={Boolean(errors.amount) || undefined}
                aria-describedby={describedBy("activate-amount", errors.amount)}
                className="pr-16 tabular-nums"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-muted-foreground">
                {gateway.currency}
              </span>
            </div>
          </FormField>
          <FormField id="activate-txId" label="Transaction ID" error={errors.txId} hint={gateway.txIdHint}>
            <Input
              id="activate-txId"
              value={txId}
              onChange={(e) => {
                setTxId(e.target.value);
                if (errors.txId) setErrors((x) => ({ ...x, txId: undefined }));
              }}
              autoComplete="off"
              spellCheck={false}
              placeholder="e.g. 48211903"
              aria-invalid={Boolean(errors.txId) || undefined}
              aria-describedby={describedBy("activate-txId", errors.txId, true)}
              className="font-mono"
            />
          </FormField>
        </div>
        <div className="flex flex-col gap-2">
          <span id="activate-receipt-label" className="text-sm font-medium text-foreground">
            Payment receipt
          </span>
          <FileDropzone
            id="activate-receipt"
            value={receipt}
            onChange={(f) => {
              setReceipt(f);
              if (f) setErrors((x) => ({ ...x, receipt: undefined }));
            }}
            invalid={Boolean(errors.receipt)}
            describedBy={["activate-receipt-label", errors.receipt ? "activate-receipt-error" : null].filter(Boolean).join(" ")}
          />
          {errors.receipt && (
            <p id="activate-receipt-error" role="alert" className="text-xs text-danger">
              {errors.receipt}
            </p>
          )}
        </div>
      </div>

      <FormAlert message={formError} />
      <Button type="submit" size="lg" className="w-full" disabled={submitting || !gateway.account}>
        {submitting ? (
          <>
            <Loader2 className="animate-spin" />
            Submitting…
          </>
        ) : (
          "Submit for Verification"
        )}
      </Button>
    </form>
  );
}
