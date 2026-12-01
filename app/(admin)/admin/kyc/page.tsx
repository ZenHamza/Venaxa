import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { KycQueue, type KycRow } from "@/components/admin/kyc/KycQueue";

export const metadata: Metadata = { title: "KYC review" };

export default async function KycPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin/kyc");

  const submissions = await prisma.kycSubmission.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    include: { user: { select: { email: true, fullName: true, kycStatus: true } } },
  });

  const rows: KycRow[] = submissions.map((submission) => ({
    id: submission.id,
    name: submission.fullName,
    email: submission.user.email,
    documentType: submission.documentType,
    documentNumber: submission.documentNumber,
    dateOfBirth: submission.dateOfBirth.toISOString().slice(0, 10),
    frontUrl: submission.frontUrl,
    backUrl: submission.backUrl,
    selfieUrl: submission.selfieUrl,
    status: submission.status,
    note: submission.reviewNote,
    submittedAt: submission.createdAt.toISOString(),
  }));

  const pending = rows.filter((row) => row.status === "PENDING").length;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">KYC review</h1>
        <p className="text-sm text-muted-foreground">
          {pending === 0 ? "No submissions waiting for review." : `${pending} submission${pending === 1 ? "" : "s"} waiting.`}
        </p>
      </header>
      <KycQueue rows={rows} />
    </div>
  );
}
