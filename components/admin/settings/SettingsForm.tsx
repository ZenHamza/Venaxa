"use client";

import * as React from "react";
import { useForm, useWatch, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AlertTriangle, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { MEMBERSHIP_PRICE_PKR } from "@/lib/mock/admin";
import { updateSettings } from "@/app/actions/admin";

const pkr = (label: string) =>
  z
    .number({ error: `Enter ${label}.` })
    .int("Use a whole number.")
    .min(0, "Can't be negative.")
    .max(1_000_000, "That's too high.");

const LEVELS = ["l1", "l2", "l3", "l4", "l5"] as const;

const schema = z
  .object({
    l1: pkr("the L1 payout"),
    l2: pkr("the L2 payout"),
    l3: pkr("the L3 payout"),
    l4: pkr("the L4 payout"),
    l5: pkr("the L5 payout"),
    pairBonus: pkr("the pair bonus"),
    minWithdrawal: pkr("a minimum").min(1, "Must be at least PKR 1."),
    maxWithdrawal: pkr("a maximum"),
    payoutGate: z.boolean(),
    enabledGateways: z.array(z.string().min(1)).min(1, "Keep at least one gateway enabled."),
  })
  .refine((v) => LEVELS.reduce((s, k) => s + v[k], 0) <= MEMBERSHIP_PRICE_PKR, {
    message: `L1–L5 together can't exceed the PKR ${formatAmount(MEMBERSHIP_PRICE_PKR)} membership.`,
    path: ["l5"],
  })
  .refine((v) => v.maxWithdrawal > v.minWithdrawal, {
    message: "The maximum must be higher than the minimum.",
    path: ["maxWithdrawal"],
  });

export type AdminSettingsValues = z.infer<typeof schema>;

export function SettingsForm({ defaults }: { defaults: AdminSettingsValues }) {
  const form = useForm<AdminSettingsValues>({ resolver: zodResolver(schema), defaultValues: defaults, mode: "onBlur" });
  const values = useWatch({ control: form.control });
  const { isDirty, isSubmitting } = form.formState;

  const distributed = LEVELS.reduce((s, k) => s + (Number.isFinite(values[k]) ? Number(values[k]) : 0), 0);
  const retained = MEMBERSHIP_PRICE_PKR - distributed;
  const over = retained < 0;

  // Live pair-bonus preview: the pair bonus comes out of the platform share, not the L1–L5 split.
  const pairBonus = Number.isFinite(values.pairBonus) ? Number(values.pairBonus) : 0;
  const afterPair = retained - pairBonus;
  const pairOver = afterPair < 0;
  const noMargin = retained <= 0;
  const pairShare = retained > 0 ? Math.min(100, (pairBonus / retained) * 100) : 100;

  const onSubmit = async (data: AdminSettingsValues) => {
    const result = await updateSettings({
      l1Bonus: data.l1,
      l2Bonus: data.l2,
      l3Bonus: data.l3,
      l4Bonus: data.l4,
      l5Bonus: data.l5,
      pairBonus: data.pairBonus,
      withdrawalMin: data.minWithdrawal,
      maxWithdrawal: data.maxWithdrawal,
      payoutGateOn: data.payoutGate,
      enabledGateways: data.enabledGateways,
    });

    if (!result.ok) {
      toast.error("Couldn't save settings", { description: result.error });
      // FIX: keep the failure visible next to the save bar.
      form.setError("root.server", { message: result.error ?? "We couldn't save your settings. Please try again." });
      return;
    }

    form.reset(data);
    toast.success("Settings saved", {
      description: data.payoutGate ? "New values apply to the next activation." : "Payouts are paused until you turn the gate back on.",
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
        {/* Affiliate payouts */}
        <Section
          title="Affiliate payouts"
          description={`Paid up the referral chain each time a member activates a PKR ${formatAmount(MEMBERSHIP_PRICE_PKR)} membership.`}
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {LEVELS.map((key, i) => (
              <MoneyField key={key} name={key} label={`Level ${i + 1}`} hint={i === 0 ? "Direct sponsor" : undefined} />
            ))}
            <MoneyField name="pairBonus" label="Pair bonus" hint="Both legs active" />
          </div>

          {/* Split preview */}
          <div className="mt-6 rounded-lg border border-border bg-background p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Split of each membership</span>
              <span className="tabular-nums">
                <span className={cn("font-semibold", over ? "text-danger" : "text-foreground")}>
                  PKR {formatAmount(distributed)}
                </span>{" "}
                <span className="text-muted-foreground">to members ·</span>{" "}
                <span className={cn("font-semibold", over ? "text-danger" : "text-primary")}>
                  PKR {formatAmount(retained)}
                </span>{" "}
                <span className="text-muted-foreground">kept</span>
              </span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-border" aria-hidden>
              {LEVELS.map((key, i) => {
                const v = Number.isFinite(values[key]) ? Number(values[key]) : 0;
                return (
                  <span
                    key={key}
                    className="h-full border-r border-background last:border-r-0"
                    style={{
                      width: `${Math.min(100, (v / MEMBERSHIP_PRICE_PKR) * 100)}%`,
                      background: over ? "#f2555a" : `rgba(161,161,170,${0.9 - i * 0.14})`,
                    }}
                  />
                );
              })}
              {!over && <span className="h-full flex-1 bg-primary" />}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Grey bars are L1 to L5 payouts; lime is the platform share.
            </p>

            {/* AUDIT-FIX: admin — the pair-bonus preview now reacts to the field in real time. */}
            <div className="mt-4 border-t border-border pt-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground">One pair bonus vs platform share</span>
                <span className="tabular-nums">
                  <span className={cn("font-semibold", pairOver || noMargin ? "text-danger" : "text-foreground")}>
                    PKR {formatAmount(pairBonus)}
                  </span>{" "}
                  <span className="text-muted-foreground">bonus ·</span>{" "}
                  <span className={cn("font-semibold", pairOver || noMargin ? "text-danger" : "text-primary")}>
                    PKR {formatAmount(pairOver ? -afterPair : Math.max(0, afterPair))}
                  </span>{" "}
                  <span className="text-muted-foreground">{pairOver ? "short" : "left"}</span>
                </span>
              </div>
              <div className="flex h-2 overflow-hidden rounded-full bg-border" aria-hidden>
                <span
                  className={cn("h-full", pairOver || noMargin ? "bg-danger" : "bg-[#F4C542]")}
                  style={{ width: `${pairShare}%` }}
                />
                {!pairOver && !noMargin && <span className="h-full flex-1 bg-primary" />}
              </div>
              <p className={cn("mt-2 text-xs leading-relaxed", pairOver || noMargin ? "text-danger" : "text-muted-foreground")}>
                {noMargin
                  ? "The L1–L5 split already uses the full membership, so there is no platform margin left for a pair bonus. Reduce the split first."
                  : pairOver
                    ? `One pair bonus is PKR ${formatAmount(-afterPair)} more than the platform keeps per membership. Lower the bonus or raise the membership price.`
                    : `The pair bonus is paid per matched pair from the PKR ${formatAmount(retained)} platform share, not from each membership's L1–L5 split.`}
              </p>
            </div>
          </div>
        </Section>

        {/* Withdrawals */}
        <Section title="Withdrawal settings" description="Limits apply to every method and every member.">
          <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
            <MoneyField name="minWithdrawal" label="Minimum withdrawal" />
            <MoneyField name="maxWithdrawal" label="Maximum withdrawal" hint="Per request" />
          </div>
        </Section>

        {/* Payout gate */}
        <Section title="Payout gate" description="A master switch for money leaving the platform.">
          <FormField
            control={form.control}
            name="payoutGate"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border border-border bg-background p-4">
                <div className="flex flex-col gap-1">
                  <FormLabel>Release payouts</FormLabel>
                  <FormDescription>
                    {field.value
                      ? "On: approved withdrawals and affiliate bonuses are paid out."
                      : "Off: withdrawals and bonuses queue up and nothing is paid until you turn this back on."}
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />
          {!values.payoutGate && (
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
              <AlertTriangle aria-hidden className="mt-1 size-4 shrink-0" />
              Members will see withdrawals as “Pending” until payouts are released.
            </p>
          )}
        </Section>

        {/* Save bar: sticks to the bottom of the content column while there are unsaved changes. */}
        <FormAlert message={form.formState.errors.root?.server?.message} />
        {isDirty && (
          <div className="sticky bottom-4 z-30 flex items-center justify-between gap-3 rounded-xl border border-border bg-popover/90 px-4 py-3 shadow-popover backdrop-blur-xl animate-in fade-in-0 slide-in-from-bottom-4 duration-300">
            <p className="text-sm text-muted-foreground">You have unsaved changes.</p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => form.reset()} disabled={isSubmitting}>
                Discard
              </Button>
              <Button type="submit" disabled={isSubmitting} className="min-w-32">
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save settings"
                )}
              </Button>
            </div>
          </div>
        )}
      </form>
    </Form>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card/40 p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function MoneyField({ name, label, hint }: { name: Path<AdminSettingsValues>; label: string; hint?: string }) {
  return (
    <FormField
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>{label}</FormLabel>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-medium text-muted-foreground">
              PKR
            </span>
            <FormControl>
              <Input
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={Number.isFinite(field.value) ? String(field.value) : ""}
                onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : e.target.valueAsNumber)}
                className="pl-11 tabular-nums"
              />
            </FormControl>
          </div>
          {hint && <FormDescription>{hint}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
