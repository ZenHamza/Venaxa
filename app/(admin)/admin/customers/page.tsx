import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { toCustomer } from "@/lib/serialize";
import { CustomersTable } from "@/components/admin/customers/CustomersTable";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin/customers");

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { sponsored: true } },
      deposits: {
        where: { verified: true },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { amount: true },
      },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Customers</h1>
        <p className="text-sm text-muted-foreground">Search members, adjust balances, and manage roles or suspensions.</p>
      </header>
      <CustomersTable initialData={users.map(toCustomer)} currentUserId={session.user.id} />
    </div>
  );
}
