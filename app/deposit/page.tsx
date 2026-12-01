import type { Metadata } from "next";
import { Check, ShieldCheck } from "lucide-react";

import { formatAmount } from "@/lib/format";
import { getDepositMethods } from "@/lib/payments";
import { Logo } from "@/components/brand/Logo";
import { ActivationForm } from "@/components/deposit/ActivationForm";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Activate your account",
  description: "Pay for Venaxa Premium with a mobile wallet, bank transfer, UPI or crypto, then upload your receipt to activate your account.",
  robots: { index: false, follow: false },
};

const STEPS = ["Account", "Activate", "Start earning"];
const INCLUDED = ["Course library", "Task marketplace", "5-level affiliate payouts", "Binary network & pair bonus", "Wallet withdrawals"];

export default async function DepositPage() {
  const methods = await getDepositMethods();

  return (
    <div className="min-h-dvh">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <ol aria-label="Sign-up progress" className="flex items-center gap-2 text-xs">
            {STEPS.map((step, i) => {
              const state = i === 0 ? "done" : i === 1 ? "current" : "todo";
              return (
                <li key={step} className="flex items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
                  {i > 0 && <span aria-hidden className="hidden h-px w-6 bg-border sm:block" />}
                  <span
                    className={
                      state === "done"
                        ? "grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"
                        : state === "current"
                          ? "grid size-5 place-items-center rounded-full border-2 border-primary text-xs font-bold text-primary"
                          : "grid size-5 place-items-center rounded-full border border-border text-xs text-muted-foreground"
                    }
                  >
                    {state === "done" ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={state === "current" ? "hidden font-medium text-foreground sm:inline" : "hidden text-muted-foreground sm:inline"}>
                    {step}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </header>

      {/* FIX: grid-cols-[minmax(0,1fr)] stops the single mobile column growing to its content (was 390px on a 375px screen). */}
      <main id="main" className="mx-auto grid max-w-5xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:py-14 grid-cols-[minmax(0,1fr)]">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">Activate Your Account</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Pay the one-time membership fee, then send us the transaction ID and receipt. We verify every payment by hand.
          </p>
          <div className="mt-8">
            <ActivationForm methods={methods} />
          </div>
        </div>

        <aside className="lg:pt-[4.5rem]">
          <div className="sticky top-8 rounded-xl border border-border bg-[radial-gradient(100%_80%_at_50%_0%,rgba(198,244,50,0.1),transparent_60%),#111113] p-6">
            <h2 className="text-sm font-semibold text-foreground">Premium Membership</h2>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">{formatAmount(SITE.membership.pkr)}</span>
              <span className="text-sm font-medium text-muted-foreground">PKR</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              ₹{SITE.membership.inr} via UPI · US${SITE.membership.usd} via Binance Pay
            </p>
            <ul className="mt-6 flex flex-col gap-3 border-t border-border pt-5">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-foreground/90">
                  <Check aria-hidden className="size-4 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 flex items-start gap-2 rounded-lg border border-border bg-background px-3 py-3 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
              Only pay to the account shown on this page. Venaxa staff will never ask for your PIN or OTP.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
