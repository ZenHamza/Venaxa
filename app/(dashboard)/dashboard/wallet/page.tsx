import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { toWalletTransaction } from "@/lib/serialize";
import { getDepositMethods } from "@/lib/payments";
import { WalletView } from "@/components/dashboard/wallet/WalletView";

export const metadata: Metadata = { title: "Wallet" };

export default async function WalletPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard/wallet");

  const [user, settings, depositMethods] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        walletBalance: true,
        kycStatus: true,
        transactions: { orderBy: { createdAt: "desc" }, take: 100 },
      },
    }),
    prisma.settings.findUnique({ where: { id: "singleton" } }),
    getDepositMethods(),
  ]);

  if (!user) redirect("/login");

  const enabledGateways = Array.isArray(settings?.enabledGateways)
    ? settings.enabledGateways.filter((gateway): gateway is string => typeof gateway === "string")
    : ["jazzcash", "easypaisa", "upi", "binance"];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Wallet</h1>
        <p className="text-sm text-muted-foreground">Deposits, withdrawals and every bonus credited to your account.</p>
      </header>
      <WalletView
        initialBalance={Number(user.walletBalance)}
        initialTransactions={user.transactions.map(toWalletTransaction)}
        enabledGateways={enabledGateways}
        gatewayMethods={depositMethods}
        kycApproved={Boolean(session.user.isAdmin) || user.kycStatus === "APPROVED"}
        withdrawalMin={Number(settings?.withdrawalMin ?? 500)}
        withdrawalMax={Number(settings?.maxWithdrawal ?? 100_000)}
      />
    </div>
  );
}
