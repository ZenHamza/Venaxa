import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, BadgeCheck, Receipt, UserPlus, Users, Wallet } from "lucide-react";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { descendantCount } from "@/lib/team";
import { toActivity } from "@/lib/serialize";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EarningsChart } from "@/components/dashboard/EarningsChart";
import { StatCard } from "@/components/dashboard/StatCard";
import CountUp from "@/components/react-bits/CountUp";
import type { ActivityStatus, EarningsPoint } from "@/lib/mock/overview";

export const metadata: Metadata = { title: "Overview" };

const amountFormatter = new Intl.NumberFormat("en-PK");
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const formatDate = (iso: string) => dateFormatter.format(new Date(`${iso}T00:00:00Z`));

const STATUS_BADGE: Record<ActivityStatus, { label: string; variant: "success" | "warning" | "destructive" }> = {
  completed: { label: "Completed", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
  rejected: { label: "Rejected", variant: "destructive" },
};

export default async function OverviewPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard");

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      fullName: true,
      createdAt: true,
      walletBalance: true,
      _count: { select: { sponsored: true } },
      transactions: { orderBy: { createdAt: "desc" }, take: 300 },
      withdrawals: { where: { status: "PENDING" }, select: { amount: true } },
    },
  });

  if (!dbUser) redirect("/login");

  const totalTeam = await descendantCount(dbUser.id);
  const pendingWithdrawal = dbUser.withdrawals.reduce((sum, row) => sum + Number(row.amount), 0);

  const dayMs = 86_400_000;
  const now = new Date();
  const windowStart =
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - 29 * dayMs;

  const buckets = new Map<string, number>();
  for (const tx of dbUser.transactions) {
    if (tx.type === "WITHDRAWAL" || tx.type === "DEPOSIT") continue;
    const key = tx.createdAt.toISOString().slice(0, 10);
    buckets.set(key, (buckets.get(key) ?? 0) + Number(tx.amount));
  }

  const earnings: EarningsPoint[] = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(windowStart + index * dayMs).toISOString().slice(0, 10);
    return { date, amount: buckets.get(date) ?? 0 };
  });

  const total30d = earnings.reduce((sum, point) => sum + point.amount, 0);
  const firstHalf = earnings.slice(0, 15).reduce((s, p) => s + p.amount, 0);
  const secondHalf = earnings.slice(15).reduce((s, p) => s + p.amount, 0);
  const change = firstHalf === 0 ? 0 : Math.round(((secondHalf - firstHalf) / firstHalf) * 100);

  const activity = dbUser.transactions.slice(0, 5).map((tx) => toActivity(tx));

  const stats = {
    totalTeam,
    totalTeamDelta: 0,
    directReferrals: dbUser._count.sponsored,
    directReferralsDelta: 0,
    walletBalance: Number(dbUser.walletBalance),
    currency: "PKR",
    pendingWithdrawal,
  };
  const user = { name: dbUser.fullName, memberSince: dbUser.createdAt.toISOString().slice(0, 10) };
  const firstName = user.name.split(" ")[0];

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Welcome back, {firstName}
        </h1>
        <p className="text-sm text-muted-foreground">Your team, earnings and wallet at a glance.</p>
      </header>

      {/* Stat cards */}
      <section aria-label="Key stats" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Team"
          icon={<Users />}
          footer={
            <span>
              <span className="font-medium text-primary">+{stats.totalTeamDelta}</span> this month
            </span>
          }
        >
          <CountUp to={stats.totalTeam} separator="," duration={1.2} trigger="load" />
        </StatCard>

        <StatCard
          label="Direct Referrals"
          icon={<UserPlus />}
          footer={
            <span>
              <span className="font-medium text-primary">+{stats.directReferralsDelta}</span> this month
            </span>
          }
        >
          <CountUp to={stats.directReferrals} duration={1} trigger="load" />
        </StatCard>

        <StatCard
          label="Wallet Balance"
          icon={<Wallet />}
          highlight
          footer={
            <span>
              {stats.currency} {amountFormatter.format(stats.pendingWithdrawal)} withdrawal pending
            </span>
          }
        >
          <span className="flex items-baseline gap-2">
            <CountUp to={stats.walletBalance} separator="," duration={1.4} trigger="load" />
            <span className="text-base font-medium text-muted-foreground">{stats.currency}</span>
          </span>
        </StatCard>

        <StatCard
          label="Active Status"
          icon={<BadgeCheck />}
          footer={<span>Premium member since {formatDate(user.memberSince)}</span>}
        >
          <span className="flex items-center gap-3">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
            </span>
            Active
          </span>
        </StatCard>
      </section>

      {/* Earnings chart */}
      <section
        aria-labelledby="earnings-heading"
        className="rounded-xl border border-border bg-[linear-gradient(180deg,#141416_0%,#0F0F11_100%)] p-5 sm:p-6"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="earnings-heading" className="text-base font-semibold text-foreground">
              Earnings (Last 30 Days)
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Referral, pair-match and task income</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              <span className="mr-1 text-sm font-medium text-muted-foreground">{stats.currency}</span>
              {amountFormatter.format(total30d)}
            </p>
            {/* FIX: hide the "+0% vs previous" comparison when there is nothing to compare. */}
            {total30d > 0 && (
            <p className={cn("mt-1 text-xs font-medium", change >= 0 ? "text-primary" : "text-danger")}>
              {change >= 0 ? "+" : ""}
              {change}% vs previous 15 days
            </p>
            )}
          </div>
        </div>
        <EarningsChart data={earnings} currency={stats.currency} />
      </section>

      {/* Recent activity */}
      <section aria-labelledby="activity-heading" className="overflow-hidden rounded-xl border border-border bg-card/40">
        <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <h2 id="activity-heading" className="text-base font-semibold text-foreground">
            Recent Activity
          </h2>
          <Link
            href="/dashboard/wallet"
            className="tap-target rounded text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            View all
          </Link>
        </div>
        {/* FIX: new members have no transactions yet; show a next step instead of an empty table. */}
        {activity.length === 0 ? (
          <EmptyState
            className="border-t border-border"
            icon={<Receipt />}
            title="No activity yet"
            description="Bonuses, task rewards and withdrawals will appear here as they happen."
            action={
              <Button asChild size="sm">
                <Link href="/dashboard/tasks">Browse tasks</Link>
              </Button>
            }
          />
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-y border-border bg-background/40 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="px-5 py-3 font-medium sm:px-6">Date</th>
                <th scope="col" className="px-5 py-3 font-medium">Type</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Amount</th>
                <th scope="col" className="px-5 py-3 font-medium sm:px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {activity.map((row) => {
                const credit = row.amount >= 0;
                const status = STATUS_BADGE[row.status];
                return (
                  <tr key={row.id} className="transition-colors hover:bg-accent/40">
                    <td className="whitespace-nowrap px-5 py-4 text-muted-foreground tabular-nums sm:px-6">
                      {formatDate(row.date)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-lg border border-border",
                            credit ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                          )}
                        >
                          {credit ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{row.type}</p>
                          <p className="truncate text-xs text-muted-foreground">{row.detail}</p>
                        </div>
                      </div>
                    </td>
                    <td
                      className={cn(
                        "whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums",
                        credit ? "text-primary" : "text-foreground",
                      )}
                    >
                      {credit ? "+" : "−"}
                      {stats.currency} {amountFormatter.format(Math.abs(row.amount))}
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <Badge variant={status.variant} dot>
                        {status.label}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
      </section>
    </div>
  );
}
