"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { formatAmount, todayIso } from "@/lib/format";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormField, describedBy } from "@/components/dashboard/FormField";
import { GatewayMark } from "@/components/payments/GatewayMark";
import { WITHDRAW_METHODS, type Transaction, type WithdrawMethodId } from "@/lib/mock/wallet";
import { requestWithdrawal } from "@/app/actions/withdrawals";

type Errors = Partial<Record<"amount" | "method" | "accountName" | "account", string>>;

const REGIONS = ["Pakistan", "India", "Global"] as const;

export function WithdrawDialog({
  open,
  onOpenChange,
  available,
  onSubmitted,
  enabledGateways,
  min = 500,
  max = 100_000,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  available: number;
  onSubmitted: (tx: Transaction) => void;
  enabledGateways?: string[];
  min?: number;
  max?: number;
}) {
  // AUDIT-FIX: admin — the withdrawal limits now come from Settings, so an admin change shows up here.
  const minimum = min;
  const maximum = max;
  const filtered =
    enabledGateways && enabledGateways.length > 0
      ? WITHDRAW_METHODS.filter((method) => enabledGateways.includes(method.id))
      : WITHDRAW_METHODS;
  const methods = filtered.length > 0 ? filtered : WITHDRAW_METHODS;
  const [amount, setAmount] = React.useState("");
  const [methodId, setMethodId] = React.useState<WithdrawMethodId | "">("");
  const [accountName, setAccountName] = React.useState("");
  const [account, setAccount] = React.useState("");
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);
  // FIX: server errors stay on the form instead of only flashing in a toast.
  const [formError, setFormError] = React.useState<string | null>(null);

  const method = methods.find((m) => m.id === methodId) ?? null;
  const canWithdraw = available >= minimum;

  const reset = () => {
    setFormError(null);
    setAmount("");
    setMethodId("");
    setAccountName("");
    setAccount("");
    setErrors({});
    setSubmitting(false);
  };

  const validate = (): Errors => {
    const next: Errors = {};
    const value = Number(amount);
    if (!amount) next.amount = "Enter how much to withdraw.";
    else if (!Number.isFinite(value) || value <= 0) next.amount = "Enter an amount above zero.";
    else if (value < minimum) next.amount = `The minimum withdrawal is PKR ${formatAmount(minimum)}.`;
    else if (value > maximum) next.amount = `The maximum withdrawal is PKR ${formatAmount(maximum)}.`;
    else if (value > available) next.amount = `You only have PKR ${formatAmount(available)} available.`;
    if (!method) next.method = "Choose where to send the money.";
    if (!accountName.trim()) next.accountName = "Enter the name on the account.";
    if (!account.trim()) next.account = method ? `Enter your ${method.accountLabel.toLowerCase()}.` : "Enter your account details.";
    else if (method && !method.pattern.test(account.trim().replace(/[\s-]/g, "")))
      next.account = `That doesn't look like a valid ${method.accountLabel.toLowerCase()}.`;
    return next;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0 || !method) {
      document.getElementById(`withdraw-${Object.keys(next)[0]}`)?.focus();
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const value = Math.round(Number(amount));
      const result = await requestWithdrawal({
        method: method.name,
        accountName: accountName.trim(),
        accountNo: account.trim(),
        amount: value,
      });

      if (!result.ok) {
        toast.error("Couldn't request the withdrawal", { description: result.error });
        setFormError(result.error ?? "We couldn't request the withdrawal. Please try again.");
        return;
      }

      onSubmitted({
        id: `t-${Date.now()}`,
        date: todayIso(),
        category: "withdrawal",
        label: `Withdrawal · ${method.name}`,
        amount: -value,
        status: "pending",
        reference: `WD-${String(Date.now()).slice(-6)}`,
      });
      toast.success(`Withdrawal of PKR ${formatAmount(value)} requested`, {
        description: `We'll send it to your ${method.name} account after review.`,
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
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Withdraw funds</DialogTitle>
            <DialogDescription>
              Available: <span className="font-medium tabular-nums text-foreground">PKR {formatAmount(available)}</span> ·
              minimum PKR {formatAmount(minimum)}
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="flex flex-col gap-5">
            {!canWithdraw && (
              <p className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
                You need at least PKR {formatAmount(minimum)} available to withdraw.
              </p>
            )}

            <FormField
              id="withdraw-amount"
              label="Amount"
              error={errors.amount}
              labelAside={
                <button
                  type="button"
                  onClick={() => {
                    setAmount(String(Math.min(available, maximum)));
                    setErrors((x) => ({ ...x, amount: undefined }));
                  }}
                  disabled={!canWithdraw}
                  className="tap-target cursor-pointer rounded text-xs font-medium text-primary hover:underline disabled:cursor-default disabled:text-muted-foreground disabled:no-underline"
                >
                  Use max
                </button>
              }
            >
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-xs font-medium text-muted-foreground">
                  PKR
                </span>
                <Input
                  id="withdraw-amount"
                  type="number"
                  inputMode="numeric"
                  min={minimum}
                  max={Math.min(available, maximum)}
                  placeholder={String(minimum)}
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (errors.amount) setErrors((x) => ({ ...x, amount: undefined }));
                  }}
                  aria-invalid={Boolean(errors.amount) || undefined}
                  aria-describedby={describedBy("withdraw-amount", errors.amount)}
                  className="pl-12 tabular-nums"
                />
              </div>
            </FormField>

            <FormField id="withdraw-method" label="Method" error={errors.method}>
              <Select
                value={methodId}
                onValueChange={(v) => {
                  setMethodId(v as WithdrawMethodId);
                  setAccount("");
                  setErrors((e) => ({ ...e, method: undefined, account: undefined }));
                }}
              >
                <SelectTrigger
                  id="withdraw-method"
                  aria-invalid={Boolean(errors.method) || undefined}
                  aria-describedby={describedBy("withdraw-method", errors.method)}
                >
                  <SelectValue placeholder="Choose a method" />
                </SelectTrigger>
                <SelectContent>
                  {REGIONS.map((region, i) => (
                    <React.Fragment key={region}>
                      {i > 0 && <SelectSeparator />}
                      <SelectGroup>
                        <SelectLabel>{region}</SelectLabel>
                        {methods.filter((m) => m.region === region).map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            <GatewayMark id={m.id} size={16} />
                            {m.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </React.Fragment>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField
              id="withdraw-account-name"
              label="Account holder name"
              error={errors.accountName}
              hint="Must match the name registered on the account."
            >
              <Input
                id="withdraw-account-name"
                value={accountName}
                onChange={(e) => {
                  setAccountName(e.target.value);
                  if (errors.accountName) setErrors((x) => ({ ...x, accountName: undefined }));
                }}
                placeholder="As written on the account"
                disabled={!method}
                autoComplete="name"
                aria-invalid={Boolean(errors.accountName) || undefined}
                aria-describedby={describedBy("withdraw-account-name", errors.accountName)}
              />
            </FormField>

            <FormField
              id="withdraw-account"
              label={method?.accountLabel ?? "Account number"}
              error={errors.account}
              hint={method ? "Double-check it. Payouts sent to a wrong account can't be reversed." : undefined}
            >
              <Input
                id="withdraw-account"
                value={account}
                onChange={(e) => {
                  setAccount(e.target.value);
                  if (errors.account) setErrors((x) => ({ ...x, account: undefined }));
                }}
                placeholder={method?.accountPlaceholder ?? "Choose a method first"}
                disabled={!method}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(errors.account) || undefined}
                aria-describedby={describedBy("withdraw-account", errors.account, method)}
                className="font-mono"
              />
            </FormField>
          </DialogBody>

          <FormAlert message={formError} className="mx-6 mb-4" />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !canWithdraw} className="min-w-40">
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" />
                  Requesting…
                </>
              ) : (
                "Request withdrawal"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
