import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SettingsView } from "@/components/dashboard/settings/SettingsView";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard/settings");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      fullName: true,
      email: true,
      phoneNumber: true,
      referralCode: true,
      passwordHash: true,
      provider: true,
      twoFactorEnabled: true,
      kycStatus: true,
      createdAt: true,
      kycSubmissions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, reviewNote: true, createdAt: true, documentType: true },
      },
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Your profile, sign-in security and identity verification, all in one place.
        </p>
      </header>
      <SettingsView
        profile={{
          fullName: user.fullName,
          email: user.email,
          phoneNumber: user.phoneNumber ?? "",
          referralCode: user.referralCode,
          memberSince: user.createdAt.toISOString(),
          provider: user.provider,
        }}
        security={{ hasPassword: Boolean(user.passwordHash), twoFactorEnabled: user.twoFactorEnabled }}
        kyc={{
          status: user.kycStatus,
          latest: user.kycSubmissions[0]
            ? {
                status: user.kycSubmissions[0].status,
                note: user.kycSubmissions[0].reviewNote,
                submittedAt: user.kycSubmissions[0].createdAt.toISOString(),
                documentType: user.kycSubmissions[0].documentType,
              }
            : null,
        }}
      />
    </div>
  );
}
