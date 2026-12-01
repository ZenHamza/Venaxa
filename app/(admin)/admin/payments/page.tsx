import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { GatewayGrid } from "@/components/admin/payments/GatewayGrid";
import { PendingDeposits } from "@/components/admin/payments/PendingDeposits";
import { PaymentMethodsManager } from "@/components/admin/payments/PaymentMethodsManager";
import { DepositsManager, type DepositRow } from "@/components/admin/payments/DepositsManager";
import { ADMIN_GATEWAYS, type PendingDeposit } from "@/lib/mock/admin";

export const metadata: Metadata = { title: "Payments" };

// Which currency each gateway collects, so an INR or USDT deposit isn't shown as PKR.
const CURRENCY_BY_GATEWAY_ID: Record<string, "PKR" | "INR" | "USDT"> = {
  upi: "INR",
  gpay: "INR",
  binance: "USDT",
  usdt: "USDT",
  btc: "USDT",
};

export default async function PaymentsPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin/payments");

  const since = new Date(Date.now() - 30 * 86_400_000);

  const [deposits, settings, volume, methods, methodCounts, recentDeposits] = await Promise.all([
    prisma.deposit.findMany({
      where: { verified: false, status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { user: { select: { fullName: true } } },
    }),
    prisma.settings.findUnique({ where: { id: "singleton" } }),
    // FIX: the gateway cards used to show invented 30-day counts from a mock array.
    prisma.deposit.groupBy({
      by: ["gateway"],
      where: { status: "APPROVED", verifiedAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.paymentMethod.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    prisma.deposit.groupBy({ by: ["gateway"], _count: { _all: true } }),
    prisma.deposit.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: { user: { select: { fullName: true, email: true } } },
    }),
  ]);

  const enabledGateways = Array.isArray(settings?.enabledGateways)
    ? settings.enabledGateways.filter((gateway): gateway is string => typeof gateway === "string")
    : ["jazzcash", "easypaisa", "upi", "binance"];

  const volumeByGateway = new Map(volume.map((row) => [row.gateway, row._count._all]));
  const idByName = new Map(ADMIN_GATEWAYS.map((gateway) => [gateway.name, gateway.id]));

  const gateways = ADMIN_GATEWAYS.map((gateway) => ({
    ...gateway,
    enabled: enabledGateways.includes(gateway.id),
    volume30d: volumeByGateway.get(gateway.name) ?? 0,
  }));

  const depositCountByName = new Map(methodCounts.map((row) => [row.gateway, row._count._all]));
  const methodRows = methods.map((method) => ({
    id: method.id,
    name: method.name,
    region: method.region,
    currency: method.currency,
    price: Number(method.price),
    accountLabel: method.accountLabel,
    accountName: method.accountName,
    accountValue: method.accountValue,
    txIdHint: method.txIdHint,
    isEnabled: method.isEnabled,
    depositCount: depositCountByName.get(method.name) ?? 0,
  }));

  const currencyByName = new Map(methods.map((method) => [method.name, method.currency]));

  const depositRows: DepositRow[] = recentDeposits.map((deposit) => ({
    id: deposit.id,
    memberName: deposit.user.fullName,
    memberEmail: deposit.user.email,
    gateway: deposit.gateway,
    currency: currencyByName.get(deposit.gateway) ?? "PKR",
    amount: Number(deposit.amount),
    status: deposit.status,
    createdAt: deposit.createdAt.toISOString(),
  }));

  const methodOptions = methods.map((method) => ({
    id: method.id,
    name: method.name,
    currency: method.currency,
  }));

  const pending: PendingDeposit[] = deposits.map((deposit) => {
    const gatewayId = idByName.get(deposit.gateway) ?? "";
    return {
      id: deposit.id,
      userId: deposit.userId,
      name: deposit.user.fullName,
      gateway: deposit.gateway,
      amount: Number(deposit.amount),
      currency: CURRENCY_BY_GATEWAY_ID[gatewayId] ?? "PKR",
      txId: deposit.txRef,
      minutesAgo: Math.max(0, Math.round((Date.now() - deposit.createdAt.getTime()) / 60_000)),
    };
  });

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Payments</h1>
        <p className="text-sm text-muted-foreground">Choose which deposit and withdrawal methods are live, and verify incoming deposits.</p>
      </header>
      <PaymentMethodsManager initial={methodRows} />
      <GatewayGrid initial={gateways} />
      <PendingDeposits initial={pending} />
      <DepositsManager rows={depositRows} methods={methodOptions} />
    </div>
  );
}
