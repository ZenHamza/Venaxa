import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SettingsForm, type AdminSettingsValues } from "@/components/admin/settings/SettingsForm";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin/settings");

  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });

  const enabledGateways = Array.isArray(settings?.enabledGateways)
    ? settings.enabledGateways.filter((gateway): gateway is string => typeof gateway === "string")
    : ["jazzcash", "easypaisa", "upi", "binance"];

  const defaults: AdminSettingsValues = {
    l1: Number(settings?.l1Bonus ?? 200),
    l2: Number(settings?.l2Bonus ?? 100),
    l3: Number(settings?.l3Bonus ?? 100),
    l4: Number(settings?.l4Bonus ?? 100),
    l5: Number(settings?.l5Bonus ?? 50),
    pairBonus: Number(settings?.pairBonus ?? 300),
    minWithdrawal: Number(settings?.withdrawalMin ?? 500),
    maxWithdrawal: Number(settings?.maxWithdrawal ?? 100_000),
    payoutGate: settings?.payoutGateOn ?? true,
    enabledGateways,
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Settings</h1>
        <p className="text-sm text-muted-foreground">Payout amounts, withdrawal limits and the payout gate.</p>
      </header>
      <SettingsForm defaults={defaults} />
    </div>
  );
}
