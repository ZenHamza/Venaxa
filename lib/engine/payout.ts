import type { Prisma } from "@prisma/client";

import { creditWallet } from "./credit";

const DEFAULT_BONUSES = [200, 100, 100, 100, 50];

const AFFILIATE_TYPES = [
  "AFFILIATE_L1",
  "AFFILIATE_L2",
  "AFFILIATE_L3",
  "AFFILIATE_L4",
  "AFFILIATE_L5",
] as const;

export async function distributeAffiliatePayouts(
  tx: Prisma.TransactionClient,
  newUserId: string,
): Promise<void> {
  const settings = await tx.settings.findUnique({ where: { id: "singleton" } });

  if (settings && !settings.payoutGateOn) {
    return;
  }

  const bonuses = settings
    ? [
        Number(settings.l1Bonus),
        Number(settings.l2Bonus),
        Number(settings.l3Bonus),
        Number(settings.l4Bonus),
        Number(settings.l5Bonus),
      ]
    : DEFAULT_BONUSES;

  const newUser = await tx.user.findUnique({
    where: { id: newUserId },
    select: { id: true, sponsorId: true, parentId: true },
  });

  if (!newUser) return;

  let sponsorId = newUser.sponsorId;

  for (let level = 1; level <= 5 && sponsorId; level += 1) {
    const sponsor = await tx.user.findUnique({
      where: { id: sponsorId },
      select: { id: true, sponsorId: true, isSuspended: true },
    });

    if (!sponsor) break;

    if (!sponsor.isSuspended) {
      const type = AFFILIATE_TYPES[level - 1];
      await creditWallet(
        tx,
        sponsor.id,
        bonuses[level - 1],
        type,
        `AFF-L${level}-${newUserId}`,
        newUserId,
      );
    }

    sponsorId = sponsor.sponsorId;
  }

  if (!newUser.parentId) return;

  const parent = await tx.user.findUnique({
    where: { id: newUser.parentId },
    select: {
      id: true,
      children: { select: { id: true, leg: true, isActive: true } },
    },
  });

  if (!parent) return;

  const hasLeft = parent.children.some((child) => child.leg === "LEFT" && child.isActive);
  const hasRight = parent.children.some((child) => child.leg === "RIGHT" && child.isActive);

  if (!hasLeft || !hasRight) return;

  const alreadyPaid = await tx.transaction.findFirst({
    where: {
      userId: parent.id,
      type: "PAIR_BONUS",
      relatedUserId: newUserId,
    },
    select: { id: true },
  });

  if (alreadyPaid) return;

  const pairBonus = Number(settings?.pairBonus ?? 300);
  await creditWallet(
    tx,
    parent.id,
    pairBonus,
    "PAIR_BONUS",
    `PAIR-${newUserId}`,
    newUserId,
  );
}
