import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { NetworkTree } from "@/components/dashboard/network/NetworkTree";
import { ReferralTree } from "@/components/dashboard/network/ReferralTree";
import { formatAmount } from "@/lib/format";
import { loadNetworkTree, loadReferralTree } from "@/lib/network-server";
import { prisma } from "@/lib/prisma";
import { activeDescendantCount, descendantCount } from "@/lib/team";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Network" };

type View = "team" | "binary";

export default async function NetworkPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard/network");

  const { view } = await searchParams;
  const mode: View = view === "binary" ? "binary" : "team";

  const [totalTeam, activeMembers, directs, settings, earned] = await Promise.all([
    descendantCount(session.user.id),
    activeDescendantCount(session.user.id),
    prisma.user.count({ where: { sponsorId: session.user.id } }),
    prisma.settings.findUnique({ where: { id: "singleton" }, select: { pairBonus: true } }),
    prisma.transaction.aggregate({
      where: {
        userId: session.user.id,
        status: "COMPLETED",
        type: { in: ["AFFILIATE_L1", "AFFILIATE_L2", "AFFILIATE_L3", "AFFILIATE_L4", "AFFILIATE_L5", "PAIR_BONUS"] },
      },
      _sum: { amount: true },
    }),
  ]);

  const networkEarnings = Number(earned._sum.amount ?? 0);
  const pairBonus = Number(settings?.pairBonus ?? 300);
  const isBinary = mode === "binary";

  const shell = (tree: ReactNode) => (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Network</h1>
          <p className="text-sm text-muted-foreground">
            {isBinary
              ? "Where each member sits in the pair-bonus legs."
              : "Everyone you referred, and the team each of them built."}
          </p>
        </div>

        {/* Only numbers the member can act on. */}
        {totalTeam > 0 ? (
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Direct</dt>
              <dd className="mt-1 font-semibold tabular-nums text-foreground">{directs}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Team</dt>
              <dd className="mt-1 font-semibold tabular-nums text-foreground">{totalTeam}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Active</dt>
              <dd className="mt-1 font-semibold tabular-nums text-primary">{activeMembers}</dd>
            </div>
            {networkEarnings > 0 ? (
              <div>
                <dt className="text-xs text-muted-foreground">Earned from team</dt>
                <dd className="mt-1 font-semibold tabular-nums text-primary">
                  PKR {formatAmount(networkEarnings)}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </header>

      <ViewTabs mode={mode} />
      {tree}
    </div>
  );

  if (isBinary) {
    const binaryRoot = await loadNetworkTree(session.user.id);
    if (!binaryRoot) redirect("/login");
    return shell(<NetworkTree root={binaryRoot} pairBonus={pairBonus} />);
  }

  const referralRoot = await loadReferralTree(session.user.id);
  if (!referralRoot) redirect("/login");
  return shell(<ReferralTree root={referralRoot} totalTeam={totalTeam} />);
}

function ViewTabs({ mode }: { mode: View }) {
  const items: { href: string; label: string; active: boolean }[] = [
    { href: "/dashboard/network", label: "My team", active: mode === "team" },
    { href: "/dashboard/network?view=binary", label: "Binary placement", active: mode === "binary" },
  ];

  return (
    <nav aria-label="Network view" className="flex w-fit items-center gap-1 rounded-lg border border-border bg-card p-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            item.active
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
