"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine, Clock, TrendingUp } from "lucide-react";

import { formatAmount } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DepositDialog } from "@/components/dashboard/wallet/DepositDialog";
import { TransactionsTable } from "@/components/dashboard/wallet/TransactionsTable";
import { WithdrawDialog } from "@/components/dashboard/wallet/WithdrawDialog";
import { type Transaction, type TxCategory } from "@/lib/mock/wallet";
import type { DepositMethodView } from "@/lib/payments";

type Filter = "all" | TxCategory;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "deposit", label: "Deposits" },
  { value: "withdrawal", label: "Withdrawals" },
  { value: "bonus", label: "Bonuses" },
];

export function WalletView({
  initialBalance,
  initialTransactions,
  enabledGateways,
  gatewayMethods,
  kycApproved = false,
  withdrawalMin = 500,
  withdrawalMax = 100_000,
}: {
  initialBalance: number;
  initialTransactions: Transaction[];
  enabledGateways?: string[];
  gatewayMethods: DepositMethodView[];
  kycApproved?: boolean;
  withdrawalMin?: number;
  withdrawalMax?: number;
}) {
  const [transactions, setTransactions] = React.useState(initialTransactions);
  const [available, setAvailable] = React.useState(initialBalance);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [depositOpen, setDepositOpen] = React.useState(false);
  const [withdrawOpen, setWithdrawOpen] = React.useState(false);

  // AUDIT-FIX: Low #6 — only show the edge fade while the tab row actually overflows.
  const tabsRef = React.useRef<HTMLDivElement>(null);
  const [tabsOverflow, setTabsOverflow] = React.useState(false);

  React.useEffect(() => {
    const node = tabsRef.current?.querySelector<HTMLElement>('[data-slot="tabs-list"]');
    if (!node) return;

    const update = () => setTabsOverflow(node.scrollWidth > node.clientWidth + 1);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(node);
    window.addEventListener("resize", update);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const filtered = React.useMemo(
    () => (filter === "all" ? transactions : transactions.filter((t) => t.category === filter)),
    [transactions, filter],
  );

  const counts = React.useMemo(() => {
    const c: Record<Filter, number> = { all: transactions.length, deposit: 0, withdrawal: 0, bonus: 0, membership: 0 };
    for (const t of transactions) c[t.category] += 1;
    return c;
  }, [transactions]);

  const pendingWithdrawals = transactions
    .filter((t) => t.category === "withdrawal" && t.status === "pending")
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const totalEarned = transactions
    .filter((t) => t.category === "bonus" && t.status === "completed")
    .reduce((sum, t) => sum + t.amount, 0);

  const addTransaction = (tx: Transaction) => {
    setTransactions((prev) => [tx, ...prev]);
    // A withdrawal request holds the money until it's paid out or rejected.
    if (tx.category === "withdrawal") setAvailable((a) => a + tx.amount);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Balance card */}
      <section
        aria-labelledby="balance-heading"
        className="relative overflow-hidden rounded-xl border border-border bg-[radial-gradient(90%_120%_at_0%_0%,rgba(198,244,50,0.13)_0%,rgba(198,244,50,0)_55%),linear-gradient(180deg,#151517_0%,#0F0F11_100%)]"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
        />
        <div className="flex flex-col gap-8 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="balance-heading" className="text-sm font-medium text-muted-foreground">
              Available balance
            </h2>
            <p className="mt-3 flex items-baseline gap-3 text-primary [text-shadow:0_0_40px_rgba(198,244,50,0.35)]">
              <span className="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">{formatAmount(available)}</span>
              <span className="text-xl font-medium text-primary/70">PKR</span>
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Minimum withdrawal PKR {formatAmount(withdrawalMin)} · paid to JazzCash, EasyPaisa, UPI, Binance and more
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
            <Button size="lg" onClick={() => setDepositOpen(true)} className="shadow-glow-sm">
              <ArrowDownToLine />
              Deposit
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => setWithdrawOpen(true)}
              disabled={!kycApproved}
              title={kycApproved ? undefined : "Complete identity verification to withdraw"}
            >
              <ArrowUpFromLine />
              Withdraw
            </Button>
          </div>
        </div>

        <dl className="grid grid-cols-1 divide-y divide-border border-t border-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3 px-6 py-4 sm:px-8">
            <Clock aria-hidden className="size-4 text-amber-300" />
            <dt className="text-sm text-muted-foreground">Pending withdrawals</dt>
            <dd className="ml-auto text-sm font-semibold tabular-nums text-foreground">PKR {formatAmount(pendingWithdrawals)}</dd>
          </div>
          <div className="flex items-center gap-3 px-6 py-4 sm:px-8">
            <TrendingUp aria-hidden className="size-4 text-primary" />
            <dt className="text-sm text-muted-foreground">Total bonuses earned</dt>
            <dd className="ml-auto text-sm font-semibold tabular-nums text-foreground">PKR {formatAmount(totalEarned)}</dd>
          </div>
        </dl>
      </section>

      {!kycApproved ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-400/10 px-5 py-4">
          <p className="text-sm text-amber-200">
            Withdrawals are locked until your identity is verified. It takes a few minutes in Settings.
          </p>
          <Button asChild size="sm" variant="outline" className="border-amber-300/40 text-amber-100">
            <Link href="/dashboard/settings">Verify identity</Link>
          </Button>
        </section>
      ) : null}

      {/* Ledger */}
      <section aria-labelledby="ledger-heading" className="overflow-hidden rounded-xl border border-border bg-card/40">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="gap-0">
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <h2 id="ledger-heading" className="text-base font-semibold text-foreground">
              Transactions
            </h2>
            {/* AUDIT-FIX: Low #6 — keep the tab bar scrollable and signal the overflow with an edge fade. */}
            <div ref={tabsRef} className="relative w-fit max-w-full min-w-0">
              <TabsList aria-label="Filter transactions">
                {FILTERS.map((f) => (
                  <TabsTrigger key={f.value} value={f.value}>
                    {f.label}
                    <span className="hidden text-xs tabular-nums opacity-60 sm:inline">{counts[f.value]}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              {tabsOverflow ? (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 rounded-r-lg bg-gradient-to-l from-card to-transparent sm:hidden"
                />
              ) : null}
            </div>
          </div>
          {/* One table for every tab: the filter only changes its data. */}
          <TransactionsTable
            data={filtered}
            emptyAction={
              <Button size="sm" onClick={() => setDepositOpen(true)}>
                Make a deposit
              </Button>
            }
          />
        </Tabs>
      </section>

      <DepositDialog
        open={depositOpen}
        onOpenChange={setDepositOpen}
        onSubmitted={addTransaction}
        methods={gatewayMethods}
      />
      <WithdrawDialog
        enabledGateways={enabledGateways}
        min={withdrawalMin}
        max={withdrawalMax}
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
        available={available}
        onSubmitted={addTransaction}
      />
    </div>
  );
}
