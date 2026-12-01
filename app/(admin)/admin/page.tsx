import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Inbox,
  ArrowDownToLine,
  ArrowUpFromLine,
  Ban,
  CheckCircle2,
  ClipboardList,
  PiggyBank,
  Settings2,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RevenueChart } from "@/components/admin/RevenueChart";
import { minutesAgoLabel, type AdminActivityKind } from "@/lib/mock/admin";

export const metadata: Metadata = { title: "Overview" };

const ACTIVITY_ICON: Record<AdminActivityKind, { icon: LucideIcon; className: string }> = {
  deposit: { icon: ArrowDownToLine, className: "text-sky-300" },
  approval: { icon: CheckCircle2, className: "text-primary" },
  withdrawal: { icon: ArrowUpFromLine, className: "text-amber-300" },
  signup: { icon: UserPlus, className: "text-foreground" },
  task: { icon: ClipboardList, className: "text-foreground" },
  rejection: { icon: XCircle, className: "text-danger" },
  suspension: { icon: Ban, className: "text-danger" },
  settings: { icon: Settings2, className: "text-muted-foreground" },
};

function Pkr({ value }: { value: number }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="text-2xl">{formatAmount(value)}</span>
      <span className="text-sm font-medium text-muted-foreground">PKR</span>
    </span>
  );
}

export default async function AdminOverviewPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin");

  const weeks = 12;
  const weekMs = 7 * 86_400_000;
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const windowStart = todayUtc - (weeks - 1) * weekMs;
  const weekAgo = new Date(todayUtc - 7 * 86_400_000);

  const [totalUsers, activeUsers, newThisWeek, depositAgg, withdrawalAgg, recentTx, recentDeposits] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.transaction.aggregate({ where: { type: "DEPOSIT", status: "COMPLETED" }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: { type: "WITHDRAWAL", status: "COMPLETED" }, _sum: { amount: true } }),
      prisma.transaction.findMany({
        where: {
          type: { in: ["DEPOSIT", "WITHDRAWAL"] },
          status: "COMPLETED",
          createdAt: { gte: new Date(windowStart) },
        },
        select: { type: true, amount: true, createdAt: true },
      }),
      prisma.deposit.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        include: { user: { select: { fullName: true } } },
      }),
    ]);

  const buckets = Array.from({ length: weeks }, () => ({ revenue: 0, payouts: 0 }));
  for (const tx of recentTx) {
    const ageIndex = Math.floor((todayUtc - tx.createdAt.getTime()) / weekMs);
    const position = weeks - 1 - Math.min(weeks - 1, Math.max(0, ageIndex));
    if (tx.type === "DEPOSIT") buckets[position].revenue += Number(tx.amount);
    else buckets[position].payouts += Number(tx.amount);
  }

  const revenueSeries = buckets.map((bucket, index) => ({
    week: new Date(windowStart + index * weekMs).toISOString().slice(0, 10),
    ...bucket,
  }));

  const totalDeposits = Number(depositAgg._sum.amount ?? 0);
  const totalWithdrawals = Number(withdrawalAgg._sum.amount ?? 0);

  const adminStats = {
    totalUsers,
    totalUsersDelta: newThisWeek,
    activeUsers,
    activeShare: totalUsers === 0 ? 0 : Math.round((activeUsers / totalUsers) * 100),
    totalDeposits,
    totalWithdrawals,
    netMargin: totalDeposits - totalWithdrawals,
    weeks,
  };

  const adminActivity = recentDeposits.map((deposit) => ({
    id: deposit.id,
    kind: (deposit.verified ? "approval" : "deposit") as AdminActivityKind,
    title: `${deposit.user.fullName} ${deposit.verified ? "deposit approved" : "submitted a deposit"}`,
    detail: `${deposit.gateway} · ${deposit.txRef}`,
    amount: Number(deposit.amount),
    minutesAgo: Math.max(0, Math.round((Date.now() - deposit.createdAt.getTime()) / 60_000)),
  }));

  const period = `Last ${adminStats.weeks} weeks`;

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Overview</h1>
        <p className="text-sm text-muted-foreground">Platform health across users, deposits and payouts.</p>
      </header>

      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6 2xl:grid-cols-5">
        <StatCard
          label="Total Users"
          className="lg:col-span-2 2xl:col-span-1"
          icon={<Users />}
          footer={
            <span>
              <span className="font-medium text-primary">+{adminStats.totalUsersDelta}</span> this week
            </span>
          }
        >
          {formatAmount(adminStats.totalUsers)}
        </StatCard>
        <StatCard label="Active Users" className="lg:col-span-2 2xl:col-span-1" icon={<UserCheck />} footer={<span>{adminStats.activeShare}% of all users have activated</span>}>
          {formatAmount(adminStats.activeUsers)}
        </StatCard>
        <StatCard label="Total Deposits" className="lg:col-span-2 2xl:col-span-1" icon={<ArrowDownToLine />} footer={<span>{period} · verified deposits</span>}>
          <Pkr value={adminStats.totalDeposits} />
        </StatCard>
        <StatCard label="Total Withdrawals" className="lg:col-span-3 2xl:col-span-1" icon={<ArrowUpFromLine />} footer={<span>{period} · paid out to members</span>}>
          <Pkr value={adminStats.totalWithdrawals} />
        </StatCard>
        <StatCard label="Net Margin" className="sm:col-span-2 lg:col-span-3 2xl:col-span-1" icon={<PiggyBank />} highlight footer={<span>{period} · deposits minus withdrawals</span>}>
          <span className="text-primary">
            <Pkr value={adminStats.netMargin} />
          </span>
        </StatCard>
      </section>

      <section
        aria-labelledby="revenue-heading"
        className="rounded-xl border border-border bg-[linear-gradient(180deg,#141416_0%,#0F0F11_100%)] p-5 sm:p-6"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="revenue-heading" className="text-base font-semibold text-foreground">
              Revenue vs Payouts
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Weekly, {period.toLowerCase()} · PKR</p>
          </div>
          <dl className="flex gap-6 text-sm">
            <div>
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-2 rounded-full bg-primary" />
                Revenue
              </dt>
              <dd className="mt-1 font-semibold tabular-nums text-foreground">{formatAmount(adminStats.totalDeposits)}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-2 rounded-full bg-[#A1A1AA]" />
                Payouts
              </dt>
              <dd className="mt-1 font-semibold tabular-nums text-foreground">{formatAmount(adminStats.totalWithdrawals)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Margin</dt>
              <dd className="mt-1 font-semibold tabular-nums text-primary">{formatAmount(adminStats.netMargin)}</dd>
            </div>
          </dl>
        </div>
        <RevenueChart data={revenueSeries} />
      </section>

      <section aria-labelledby="feed-heading" className="overflow-hidden rounded-xl border border-border bg-card/40">
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <h2 id="feed-heading" className="text-base font-semibold text-foreground">
            Recent activity
          </h2>
          <Link
            href="/admin/payments"
            className="tap-target rounded text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Review deposits
          </Link>
        </div>
        {/* FIX: a fresh platform has no deposits yet; explain the empty feed and offer the next step. */}
        {adminActivity.length === 0 ? (
          <EmptyState
            icon={<Inbox />}
            title="No activity yet"
            description="Deposits, approvals and payouts will appear here as members join."
            action={
              <Button asChild size="sm" variant="outline">
                <Link href="/admin/payments">Check payment gateways</Link>
              </Button>
            }
          />
        ) : (
        <ol className="divide-y divide-border">
          {adminActivity.map((item) => {
            const { icon: Icon, className } = ACTIVITY_ICON[item.kind];
            return (
              <li key={item.id} className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-accent/40 sm:px-6">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-background">
                  <Icon aria-hidden className={cn("size-4", className)} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
                </div>
                {item.amount !== undefined && (
                  <span
                    className={cn(
                      "hidden shrink-0 text-sm font-semibold tabular-nums sm:block",
                      item.amount >= 0 ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {item.amount >= 0 ? "+" : "−"}PKR {formatAmount(Math.abs(item.amount))}
                  </span>
                )}
                <time className="w-16 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                  {minutesAgoLabel(item.minutesAgo)}
                </time>
              </li>
            );
          })}
        </ol>
        )}
      </section>
    </div>
  );
}
