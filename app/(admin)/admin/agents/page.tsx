import type { Metadata } from "next";
import Link from "next/link";
import { UserCog } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { prisma } from "@/lib/prisma";
import { descendantCount } from "@/lib/team";

export const metadata: Metadata = { title: "Agents" };

/** Commission = completed affiliate (L1–L5) and pair bonuses. Task rewards aren't commission. */
const COMMISSION_TYPES = ["AFFILIATE_L1", "AFFILIATE_L2", "AFFILIATE_L3", "AFFILIATE_L4", "AFFILIATE_L5", "PAIR_BONUS"] as const;

export default async function AgentsPage() {
  // Real agents from the database (was mock data).
  const rows = await prisma.user.findMany({
    where: { isAgent: true },
    select: { id: true, fullName: true, email: true, _count: { select: { sponsored: true } } },
  });
  const ids = rows.map((r) => r.id);
  const [sums, teamSizes] = await Promise.all([
    ids.length
      ? prisma.transaction.groupBy({
          by: ["userId"],
          where: { userId: { in: ids }, status: "COMPLETED", type: { in: [...COMMISSION_TYPES] } },
          _sum: { amount: true },
        })
      : Promise.resolve([]),
    Promise.all(ids.map((id) => descendantCount(id))),
  ]);
  const commissionOf = new Map(sums.map((s) => [s.userId, Number(s._sum.amount ?? 0)]));

  const agents = rows
    .map((r, i) => ({
      id: r.id,
      name: r.fullName,
      email: r.email,
      referrals: r._count.sponsored,
      teamSize: teamSizes[i],
      commission: commissionOf.get(r.id) ?? 0,
    }))
    .sort((a, b) => b.commission - a.commission);
  const totalCommission = agents.reduce((s, a) => s + a.commission, 0);
  const totalTeam = agents.reduce((s, a) => s + a.teamSize, 0);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Agents</h1>
          <p className="text-sm text-muted-foreground">Ranked by commission earned. Promote a member from Customers.</p>
        </div>
        <dl className="flex gap-6 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Agents</dt>
            <dd className="mt-1 font-semibold tabular-nums text-foreground">{agents.length}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Combined teams</dt>
            <dd className="mt-1 font-semibold tabular-nums text-foreground">{formatAmount(totalTeam)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Commission paid</dt>
            <dd className="mt-1 font-semibold tabular-nums text-primary">PKR {formatAmount(totalCommission)}</dd>
          </div>
        </dl>
      </header>

      <section aria-label="Agents" className="overflow-hidden rounded-xl border border-border bg-card/40">
        {/* FIX: empty state with a next step when no one has been promoted yet. */}
        {agents.length === 0 ? (
          <EmptyState
            icon={<UserCog />}
            title="No agents yet"
            description="Promote a member to Agent from the Customers page and they'll be ranked here."
            action={
              <Button asChild size="sm" variant="outline">
                <Link href="/admin/customers">Go to Customers</Link>
              </Button>
            }
          />
        ) : (
        <Table className="min-w-[560px]">
          <TableHeader>
            <tr>
              <TableHead className="h-10 w-12">#</TableHead>
              <TableHead className="h-10">Name</TableHead>
              <TableHead className="h-10 text-right">Referrals</TableHead>
              <TableHead className="h-10 text-right">Team size</TableHead>
              <TableHead className="h-10 text-right">Commission earned</TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {agents.map((a, i) => (
              <TableRow key={a.id}>
                <TableCell className="py-3 tabular-nums">
                  <span
                    className={cn(
                      "grid size-6 place-items-center rounded-full text-xs font-semibold",
                      i === 0 ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                    )}
                  >
                    {i + 1}
                  </span>
                </TableCell>
                <TableCell className="py-3">
                  <p className="whitespace-nowrap font-medium text-foreground">{a.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.email}</p>
                </TableCell>
                <TableCell className="py-3 text-right tabular-nums">{a.referrals}</TableCell>
                <TableCell className="py-3 text-right tabular-nums">{formatAmount(a.teamSize)}</TableCell>
                <TableCell className="whitespace-nowrap py-3 text-right font-semibold tabular-nums text-primary">
                  PKR {formatAmount(a.commission)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        )}
      </section>
    </div>
  );
}
