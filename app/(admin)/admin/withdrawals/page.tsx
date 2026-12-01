import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { WithdrawalQueue, type WithdrawalRow } from "@/components/admin/withdrawals/WithdrawalQueue";

export const metadata: Metadata = { title: "Withdrawals" };

export default async function WithdrawalsPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin/withdrawals");

  const rows = await prisma.withdrawal.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    include: { user: { select: { email: true, fullName: true } } },
  });

  const data: WithdrawalRow[] = rows.map((row) => ({
    id: row.id,
    name: row.user.fullName,
    email: row.user.email,
    method: row.method,
    accountName: row.accountName,
    accountNo: row.accountNo,
    amount: Number(row.amount),
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  }));

  const pending = data.filter((row) => row.status === "PENDING").length;
  const pendingTotal = data.filter((row) => row.status === "PENDING").reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Withdrawals</h1>
        <p className="text-sm text-muted-foreground">
          {pending === 0
            ? "No withdrawal requests waiting."
            : `${pending} request${pending === 1 ? "" : "s"} waiting · PKR ${pendingTotal.toLocaleString("en-PK")} held`}
        </p>
      </header>
      <WithdrawalQueue rows={data} />
    </div>
  );
}
