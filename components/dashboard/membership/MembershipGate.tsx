"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, Lock, Wallet } from "lucide-react";
import { toast } from "sonner";

import { formatAmount } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { activateWithWallet } from "@/app/actions/activation";

/**
 * Shown wherever membership is required (course player, task marketplace).
 * Activates straight from the wallet when the balance covers it; otherwise sends the
 * member to top up.
 */
export function MembershipGate({
  title,
  description,
  price,
  balance,
}: {
  title: string;
  description: string;
  price: number;
  balance: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const canPay = balance >= price;

  const activate = async () => {
    setBusy(true);
    try {
      const result = await activateWithWallet();
      if (!result.ok) {
        toast.error("Couldn't activate membership", { description: result.error });
        return;
      }
      toast.success("Membership activated", { description: "Everything is unlocked. Welcome in." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center rounded-2xl border border-primary/25 bg-[radial-gradient(100%_90%_at_50%_0%,rgba(198,244,50,0.12),transparent_60%),#111113] px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full border border-primary/30 bg-background text-primary">
        <Lock aria-hidden className="size-5" />
      </span>

      <h2 className="mt-5 text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>

      <p className="mt-6 flex items-baseline gap-1.5">
        <span className="text-3xl font-semibold tabular-nums text-foreground">{formatAmount(price)}</span>
        <span className="text-sm font-medium text-muted-foreground">PKR · one time</span>
      </p>

      <ul className="mt-5 flex flex-col gap-2 text-left text-sm text-foreground/90">
        {["Full course library", "Paid task marketplace", "Affiliate and pair bonuses", "Wallet withdrawals"].map((item) => (
          <li key={item} className="flex items-center gap-2.5">
            <Check aria-hidden className="size-4 text-primary" />
            {item}
          </li>
        ))}
      </ul>

      <div className="mt-7 flex w-full flex-col gap-2">
        {canPay ? (
          <>
            <Button onClick={activate} disabled={busy} size="lg" className="w-full">
              {busy ? (
                <>
                  <Loader2 className="animate-spin" />
                  Activating…
                </>
              ) : (
                <>
                  <Wallet />
                  Pay PKR {formatAmount(price)} from wallet
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground">
              Wallet balance: PKR {formatAmount(balance)} · the membership price is deducted instantly.
            </p>
          </>
        ) : (
          <>
            <Button asChild size="lg" className="w-full">
              <Link href="/deposit">Add PKR {formatAmount(price - balance)} to unlock</Link>
            </Button>
            <p className="text-xs text-muted-foreground">
              Wallet balance: PKR {formatAmount(balance)} of PKR {formatAmount(price)}. Deposit the difference and come
              back — it takes one click.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
