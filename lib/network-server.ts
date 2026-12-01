import type { TxType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import {
  NETWORK_DEPTH,
  REFERRAL_DEPTH,
  REFERRAL_MAX_NODES,
  type NetworkNode,
  type ReferralNode,
} from "@/lib/network";

/** Transaction types that count as a member's earnings. */
export const EARNING_TYPES: TxType[] = [
  "AFFILIATE_L1",
  "AFFILIATE_L2",
  "AFFILIATE_L3",
  "AFFILIATE_L4",
  "AFFILIATE_L5",
  "PAIR_BONUS",
  "TASK_EARNING",
];

type Row = {
  id: string;
  fullName: string;
  referralCode: string;
  isActive: boolean;
  isSuspended: boolean;
  leg: "LEFT" | "RIGHT" | null;
  parentId: string | null;
  sponsorId: string | null;
  createdAt: Date;
};

const SELECT = {
  id: true,
  fullName: true,
  referralCode: true,
  isActive: true,
  isSuspended: true,
  leg: true,
  parentId: true,
  sponsorId: true,
  createdAt: true,
} as const;

/** Total completed earnings per user, for the given ids. */
export async function earningsByUser(userIds: string[]): Promise<Map<string, number>> {
  if (userIds.length === 0) return new Map();
  const sums = await prisma.transaction.groupBy({
    by: ["userId"],
    where: { userId: { in: userIds }, status: "COMPLETED", type: { in: EARNING_TYPES } },
    _sum: { amount: true },
  });
  return new Map(sums.map((s) => [s.userId, Number(s._sum.amount ?? 0)]));
}

/**
 * Loads the binary placement tree under `rootId`, NETWORK_DEPTH levels deep (one query per level).
 * Returns null if the root user doesn't exist.
 */
export async function loadNetworkTree(rootId: string): Promise<NetworkNode | null> {
  const root = await prisma.user.findUnique({ where: { id: rootId }, select: SELECT });
  if (!root) return null;

  const rows: Row[] = [root];
  let frontier = [root.id];
  for (let level = 1; level < NETWORK_DEPTH && frontier.length > 0; level++) {
    const children = await prisma.user.findMany({ where: { parentId: { in: frontier } }, select: SELECT });
    rows.push(...children);
    frontier = children.map((c) => c.id);
  }

  const ids = rows.map((r) => r.id);
  const sponsorIds = [...new Set(rows.map((r) => r.sponsorId).filter((id): id is string => Boolean(id)))];
  const [earnings, sponsors] = await Promise.all([
    earningsByUser(ids),
    prisma.user.findMany({ where: { id: { in: sponsorIds } }, select: { id: true, fullName: true } }),
  ]);
  const sponsorName = new Map(sponsors.map((s) => [s.id, s.fullName]));

  const childrenOf = new Map<string, Row[]>();
  for (const row of rows) {
    if (!row.parentId) continue;
    const list = childrenOf.get(row.parentId) ?? [];
    list.push(row);
    childrenOf.set(row.parentId, list);
  }

  const build = (row: Row, level: number): NetworkNode => {
    const kids = level + 1 < NETWORK_DEPTH ? (childrenOf.get(row.id) ?? []) : [];
    const leftRow = kids.find((k) => k.leg === "LEFT") ?? null;
    const rightRow = kids.find((k) => k.leg === "RIGHT") ?? null;
    return {
      id: row.id,
      name: row.fullName,
      referralCode: row.referralCode,
      active: row.isActive && !row.isSuspended,
      isYou: row.id === rootId,
      level,
      leg: row.id === rootId ? "root" : row.leg === "RIGHT" ? "right" : "left",
      earnings: earnings.get(row.id) ?? 0,
      joined: row.createdAt.toISOString().slice(0, 10),
      sponsor: row.sponsorId ? (sponsorName.get(row.sponsorId) ?? null) : null,
      left: leftRow ? build(leftRow, level + 1) : null,
      right: rightRow ? build(rightRow, level + 1) : null,
    };
  };

  return build(root, 0);
}

/**
 * Loads the referral (sponsor) tree under `rootId`: every member they personally
 * brought in, plus the team each of them built. Unlike the binary placement tree
 * a parent can have any number of children, which is how commissions flow.
 *
 * One query per level, capped by REFERRAL_DEPTH and REFERRAL_MAX_NODES. A node's
 * `directs` count comes from the database, so a capped branch still shows the
 * true number of people under it.
 */
export async function loadReferralTree(rootId: string): Promise<ReferralNode | null> {
  const root = await prisma.user.findUnique({ where: { id: rootId }, select: SELECT });
  if (!root) return null;

  const rows: Row[] = [root];
  const seen = new Set<string>([root.id]);
  let frontier = [root.id];

  for (let level = 1; level < REFERRAL_DEPTH && frontier.length > 0; level += 1) {
    const children = await prisma.user.findMany({
      where: { sponsorId: { in: frontier } },
      select: SELECT,
      orderBy: { createdAt: "asc" },
    });

    const room = REFERRAL_MAX_NODES - rows.length;
    if (children.length > room) {
      rows.push(...children.slice(0, Math.max(room, 0)));
      break;
    }

    rows.push(...children);
    frontier = children.map((child) => child.id).filter((id) => !seen.has(id));
    for (const id of frontier) seen.add(id);
  }

  const ids = rows.map((row) => row.id);
  const sponsorIds = [...new Set(rows.map((row) => row.sponsorId).filter((id): id is string => Boolean(id)))];

  const [earnings, sponsors, directCounts] = await Promise.all([
    earningsByUser(ids),
    prisma.user.findMany({ where: { id: { in: sponsorIds } }, select: { id: true, fullName: true } }),
    prisma.user.groupBy({
      by: ["sponsorId"],
      where: { sponsorId: { in: ids } },
      _count: { _all: true },
    }),
  ]);

  const sponsorName = new Map(sponsors.map((sponsor) => [sponsor.id, sponsor.fullName]));
  const directCount = new Map<string | null, number>(
    directCounts.map((row) => [row.sponsorId, row._count._all]),
  );

  const childrenOf = new Map<string, Row[]>();
  for (const row of rows) {
    if (!row.sponsorId || row.id === rootId) continue;
    const list = childrenOf.get(row.sponsorId) ?? [];
    list.push(row);
    childrenOf.set(row.sponsorId, list);
  }

  const build = (row: Row, level: number): ReferralNode => ({
    id: row.id,
    name: row.fullName,
    referralCode: row.referralCode,
    active: row.isActive && !row.isSuspended,
    isYou: row.id === rootId,
    level,
    earnings: earnings.get(row.id) ?? 0,
    joined: row.createdAt.toISOString().slice(0, 10),
    sponsor: row.sponsorId ? (sponsorName.get(row.sponsorId) ?? null) : null,
    directs: directCount.get(row.id) ?? 0,
    children: (childrenOf.get(row.id) ?? []).map((child) => build(child, level + 1)),
  });

  return build(root, 0);
}
