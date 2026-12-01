"use client";

import * as React from "react";
import { Loader2, Minus, Plus, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatAmount, formatDate } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Customer, CustomerRole, CustomerStatus } from "@/lib/mock/admin";

export type CustomerChanges = { next: Customer; summary: string[] };

type Adjustment = { id: number; amount: number };

const STATUS_BADGE: Record<CustomerStatus, { label: string; variant: "success" | "muted" | "destructive" }> = {
  active: { label: "Active", variant: "success" },
  inactive: { label: "Inactive", variant: "muted" },
  suspended: { label: "Suspended", variant: "destructive" },
};

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function EditCustomerDialog({
  customer,
  currentUserId,
  onOpenChange,
  onSave,
}: {
  customer: Customer | null;
  currentUserId: string;
  onOpenChange: (open: boolean) => void;
  /** Resolves to an error message when saving failed, or null on success. */
  onSave: (id: string, changes: CustomerChanges) => Promise<string | null>;
}) {
  return (
    <Dialog open={Boolean(customer)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {/* Keyed so every open starts from the row's current values. */}
        {customer && (
          <EditForm
            key={customer.id}
            customer={customer}
            currentUserId={currentUserId}
            onCancel={() => onOpenChange(false)}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditForm({
  customer,
  currentUserId,
  onCancel,
  onSave,
}: {
  customer: Customer;
  currentUserId: string;
  onCancel: () => void;
  /** Resolves to an error message when saving failed, or null on success. */
  onSave: (id: string, changes: CustomerChanges) => Promise<string | null>;
}) {
  const [addValue, setAddValue] = React.useState("");
  const [removeValue, setRemoveValue] = React.useState("");
  const [fundError, setFundError] = React.useState<{ field: "add" | "remove"; message: string } | null>(null);
  const [adjustments, setAdjustments] = React.useState<Adjustment[]>([]);
  const [suspended, setSuspended] = React.useState(customer.status === "suspended");
  const [isAgent, setIsAgent] = React.useState(customer.role === "agent");
  const [isAdmin, setIsAdmin] = React.useState(customer.role === "admin");
  const [saving, setSaving] = React.useState(false);
  // FIX: a failed save used to leave the button stuck on "Saving…" with no message.
  const [formError, setFormError] = React.useState<string | null>(null);

  // FIX: self-demotion was compared against a fake admin email, so the guard never fired for the real admin.
  const isSelf = customer.id === currentUserId;
  const delta = adjustments.reduce((s, a) => s + a.amount, 0);
  const newBalance = customer.balance + delta;
  const role: CustomerRole = isAdmin ? "admin" : isAgent ? "agent" : "user";
  const status: CustomerStatus = suspended ? "suspended" : customer.status === "suspended" ? (customer.deposit > 0 ? "active" : "inactive") : customer.status;
  const dirty = adjustments.length > 0 || role !== customer.role || status !== customer.status;

  const parse = (raw: string) => {
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 && Number.isInteger(value) ? value : null;
  };

  const addFunds = () => {
    const value = parse(addValue);
    if (!value) return setFundError({ field: "add", message: "Enter a whole amount above zero." });
    setAdjustments((a) => [...a, { id: Date.now(), amount: value }]);
    setAddValue("");
    setFundError(null);
  };

  const removeFunds = () => {
    const value = parse(removeValue);
    if (!value) return setFundError({ field: "remove", message: "Enter a whole amount above zero." });
    if (value > newBalance)
      return setFundError({ field: "remove", message: `Only PKR ${formatAmount(newBalance)} is left to remove.` });
    setAdjustments((a) => [...a, { id: Date.now(), amount: -value }]);
    setRemoveValue("");
    setFundError(null);
  };

  const save = async () => {
    const summary: string[] = [];
    if (delta !== 0) summary.push(`${delta > 0 ? "+" : "−"}PKR ${formatAmount(Math.abs(delta))}`);
    if (status !== customer.status) summary.push(status === "suspended" ? "suspended" : "reinstated");
    if (role !== customer.role) summary.push(role === "user" ? "role removed" : `now ${role}`);

    setFormError(null);
    setSaving(true);
    const error = await onSave(customer.id, { next: { ...customer, balance: newBalance, role, status }, summary });
    if (error) {
      setSaving(false);
      setFormError(error);
    }
  };

  const badge = STATUS_BADGE[status];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <DialogHeader className="pb-5">
        <div className="flex items-center gap-4">
          <Avatar className="size-12 ring-1 ring-border">
            <AvatarFallback className="bg-primary/15 text-sm text-primary">{initials(customer.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <DialogTitle className="truncate">{customer.name}</DialogTitle>
            <DialogDescription className="truncate">
              <span className="font-mono">{customer.id}</span> · {customer.email}
            </DialogDescription>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant={badge.variant} dot>
                {badge.label}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Joined {formatDate(customer.joined)} · {customer.referrals} referrals
              </span>
            </div>
          </div>
        </div>
      </DialogHeader>

      <DialogBody className="flex flex-col gap-6">
        {/* Balance */}
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border">
          <div className="bg-background px-4 py-3">
            <p className="text-xs text-muted-foreground">Current balance</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">PKR {formatAmount(customer.balance)}</p>
          </div>
          <div className="bg-background px-4 py-3">
            <p className="text-xs text-muted-foreground">After save</p>
            <p
              className={cn(
                "mt-1 text-xl font-semibold tabular-nums",
                delta > 0 ? "text-primary" : delta < 0 ? "text-danger" : "text-foreground",
              )}
            >
              PKR {formatAmount(newBalance)}
            </p>
          </div>
        </div>

        {/* Funds */}
        <div className="grid gap-4 sm:grid-cols-2">
          <FundControl
            id="add-funds"
            label="Add funds"
            value={addValue}
            onChange={setAddValue}
            onSubmit={addFunds}
            tone="add"
            error={fundError?.field === "add" ? fundError.message : null}
          />
          <FundControl
            id="remove-funds"
            label="Remove funds"
            value={removeValue}
            onChange={setRemoveValue}
            onSubmit={removeFunds}
            tone="remove"
            error={fundError?.field === "remove" ? fundError.message : null}
          />
        </div>

        {adjustments.length > 0 && (
          <ul aria-label="Pending balance changes" className="flex flex-wrap gap-2">
            {adjustments.map((a) => (
              <li
                key={a.id}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border py-1 pl-3 pr-1 text-xs font-medium tabular-nums",
                  a.amount > 0 ? "border-primary/30 bg-primary/10 text-primary" : "border-destructive/30 bg-destructive/10 text-danger",
                )}
              >
                {a.amount > 0 ? "+" : "−"}PKR {formatAmount(Math.abs(a.amount))}
                <button
                  type="button"
                  onClick={() => setAdjustments((list) => list.filter((x) => x.id !== a.id))}
                  aria-label={`Undo ${a.amount > 0 ? "adding" : "removing"} PKR ${formatAmount(Math.abs(a.amount))}`}
                  className="tap-target grid size-5 cursor-pointer place-items-center rounded-full hover:bg-white/10"
                >
                  <X className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Toggles */}
        <div className="divide-y divide-border rounded-lg border border-border">
          <ToggleRow
            id="suspend"
            label="Suspend account"
            description="Blocks login, withdrawals and new payouts."
            checked={suspended}
            onCheckedChange={setSuspended}
            danger
            disabled={isSelf}
            disabledHint="You can't suspend your own account."
          />
          <ToggleRow
            id="agent"
            label="Promote to Agent"
            description="Shows on the Agents page and earns agent commission."
            checked={isAgent}
            onCheckedChange={setIsAgent}
          />
          <ToggleRow
            id="admin"
            label="Promote to Admin"
            description="Full access to this admin panel."
            checked={isAdmin}
            onCheckedChange={setIsAdmin}
            disabled={isSelf}
            disabledHint="You can't change your own admin access."
          />
        </div>
      </DialogBody>

      <FormAlert message={formError} className="mx-6 mb-4" />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="button" onClick={save} disabled={!dirty || saving} className="min-w-32">
          {saving ? (
            <>
              <Loader2 className="animate-spin" />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </DialogFooter>
    </div>
  );
}

function FundControl({
  id,
  label,
  value,
  onChange,
  onSubmit,
  tone,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  tone: "add" | "remove";
  error: string | null;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-medium text-muted-foreground">
            PKR
          </span>
          <Input
            id={id}
            type="number"
            inputMode="numeric"
            min={1}
            placeholder="0"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSubmit();
              }
            }}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className="h-10 pl-11 tabular-nums"
          />
        </div>
        <Button
          type="button"
          onClick={onSubmit}
          className={cn(
            "h-10 px-3",
            tone === "add"
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "bg-destructive text-white hover:bg-destructive/90",
          )}
          aria-label={tone === "add" ? "Add funds" : "Remove funds"}
        >
          {tone === "add" ? <Plus /> : <Minus />}
          {tone === "add" ? "Add" : "Remove"}
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  danger = false,
  disabled = false,
  disabledHint,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  danger?: boolean;
  disabled?: boolean;
  disabledHint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-4">
      <div className="min-w-0">
        <Label htmlFor={id} className={cn(danger && checked && "text-danger")}>
          {label}
        </Label>
        <p id={`${id}-desc`} className="mt-1 text-xs text-muted-foreground">
          {disabled && disabledHint ? disabledHint : description}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-describedby={`${id}-desc`}
        className={cn(danger && "data-[state=checked]:bg-destructive [&[data-state=checked]>span]:bg-white")}
      />
    </div>
  );
}
