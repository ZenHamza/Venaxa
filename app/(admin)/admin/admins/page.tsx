import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AdminsTable, type AdminUser } from "@/components/admin/AdminsTable";

export const metadata: Metadata = { title: "Admins" };

export default async function AdminsPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/dashboard");

  const rows = await prisma.user.findMany({
    where: { isAdmin: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, fullName: true, email: true, createdAt: true },
  });
  const admins: AdminUser[] = rows.map((r) => ({
    id: r.id,
    name: r.fullName,
    email: r.email,
    addedOn: r.createdAt.toISOString().slice(0, 10),
  }));

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Admins</h1>
        <p className="text-sm text-muted-foreground">
          People with access to this panel. Promote a member from Customers to add someone.
        </p>
      </header>
      <AdminsTable admins={admins} currentUserId={session.user.id} />
    </div>
  );
}
