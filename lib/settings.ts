import { prisma } from "@/lib/prisma";

/**
 * Business settings that are safe to render in public copy.
 * One reader for the landing page, deposit page and any other surface that must
 * never drift from what the admin panel has saved.
 */
export type PublicSettings = {
  l1: number;
  l2: number;
  l3: number;
  l4: number;
  l5: number;
  pairBonus: number;
  minWithdrawal: number;
  maxWithdrawal: number;
  payoutGate: boolean;
  enabledGateways: string[];
};

export const DEFAULT_SETTINGS: PublicSettings = {
  l1: 200,
  l2: 100,
  l3: 100,
  l4: 100,
  l5: 50,
  pairBonus: 300,
  minWithdrawal: 500,
  maxWithdrawal: 100_000,
  payoutGate: true,
  enabledGateways: ["jazzcash", "easypaisa", "upi", "binance"],
};

export async function getPublicSettings(): Promise<PublicSettings> {
  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  if (!settings) return DEFAULT_SETTINGS;

  const gateways = Array.isArray(settings.enabledGateways)
    ? settings.enabledGateways.filter((gateway): gateway is string => typeof gateway === "string")
    : [];

  return {
    l1: Number(settings.l1Bonus),
    l2: Number(settings.l2Bonus),
    l3: Number(settings.l3Bonus),
    l4: Number(settings.l4Bonus),
    l5: Number(settings.l5Bonus),
    pairBonus: Number(settings.pairBonus),
    minWithdrawal: Number(settings.withdrawalMin),
    maxWithdrawal: Number(settings.maxWithdrawal),
    payoutGate: settings.payoutGateOn,
    enabledGateways: gateways.length > 0 ? gateways : DEFAULT_SETTINGS.enabledGateways,
  };
}
