import test from "node:test";
import assert from "node:assert/strict";
import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true });

test("binary placement and affiliate payouts are correct and idempotent", async () => {
  const { prisma } = await import("../lib/prisma");
  const { activateUser } = await import("../lib/engine/activation");

  const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = (name: string) => `${name}-${tag}@engine.test`;

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: {
      l1Bonus: 200,
      l2Bonus: 100,
      l3Bonus: 100,
      l4Bonus: 100,
      l5Bonus: 50,
      pairBonus: 300,
      payoutGateOn: true,
    },
    create: {
      id: "singleton",
      l1Bonus: 200,
      l2Bonus: 100,
      l3Bonus: 100,
      l4Bonus: 100,
      l5Bonus: 50,
      pairBonus: 300,
      withdrawalMin: 500,
      payoutGateOn: true,
    },
  });

  const root = await prisma.user.create({
    data: {
      email: email("root"),
      fullName: "Root Sponsor",
      referralCode: `R${tag.slice(-7)}`.toUpperCase().slice(0, 8),
      isActive: true,
      walletBalance: 0,
    },
  });

  const a = await prisma.user.create({
    data: {
      email: email("a"),
      fullName: "Sponsor A",
      referralCode: `A${tag.slice(-7)}`.toUpperCase().slice(0, 8),
      sponsorId: root.id,
      walletBalance: 0,
    },
  });

  const b = await prisma.user.create({
    data: {
      email: email("b"),
      fullName: "Left Child B",
      referralCode: `B${tag.slice(-7)}`.toUpperCase().slice(0, 8),
      sponsorId: a.id,
      walletBalance: 0,
    },
  });

  const c = await prisma.user.create({
    data: {
      email: email("c"),
      fullName: "Right Child C",
      referralCode: `C${tag.slice(-7)}`.toUpperCase().slice(0, 8),
      sponsorId: a.id,
      walletBalance: 0,
    },
  });

  const d = await prisma.user.create({
    data: {
      email: email("d"),
      fullName: "Deferred D",
      referralCode: `D${tag.slice(-7)}`.toUpperCase().slice(0, 8),
      sponsorId: a.id,
      walletBalance: 0,
    },
  });

  try {
    await activateUser(a.id);
    await activateUser(b.id);

    const aAfterB = await prisma.user.findUniqueOrThrow({ where: { id: a.id } });
    const bPairsBefore = await prisma.transaction.count({
      where: { userId: a.id, type: "PAIR_BONUS" },
    });
    assert.equal(bPairsBefore, 0, "no pair bonus until both legs are active");
    assert.equal(Number(aAfterB.walletBalance), 200, "A gets L1 for B");

    const placedB = await prisma.user.findUniqueOrThrow({ where: { id: b.id } });
    assert.equal(placedB.leg, "LEFT");
    assert.equal(placedB.parentId, a.id);
    assert.equal(placedB.depth, 2);

    await activateUser(c.id);

    const placedC = await prisma.user.findUniqueOrThrow({ where: { id: c.id } });
    assert.equal(placedC.leg, "RIGHT");
    assert.equal(placedC.parentId, a.id);

    const aAfterC = await prisma.user.findUniqueOrThrow({ where: { id: a.id } });
    const rootAfterC = await prisma.user.findUniqueOrThrow({ where: { id: root.id } });

    assert.equal(Number(aAfterC.walletBalance), 700, "A: L1(200) + L1(200) + pair(300)");
    assert.equal(Number(rootAfterC.walletBalance), 400, "Root: L1(200) + L2(100) + L2(100)");

    const pairBonuses = await prisma.transaction.findMany({
      where: { userId: a.id, type: "PAIR_BONUS" },
    });
    assert.equal(pairBonuses.length, 1, "one pair bonus for the pair");

    const txCountBeforeRetry = await prisma.transaction.count();
    const retry = await activateUser(c.id);
    const txCountAfterRetry = await prisma.transaction.count();

    assert.equal(retry.activated, false, "second activation is a no-op");
    assert.equal(txCountAfterRetry, txCountBeforeRetry, "no double payout on retry");

    const aFinal = await prisma.user.findUniqueOrThrow({ where: { id: a.id } });
    assert.equal(Number(aFinal.walletBalance), 700);

    await prisma.settings.update({ where: { id: "singleton" }, data: { payoutGateOn: false } });
    const balanceBeforeGate = Number(aFinal.walletBalance);
    await activateUser(d.id);
    const aAfterGate = await prisma.user.findUniqueOrThrow({ where: { id: a.id } });
    assert.equal(Number(aAfterGate.walletBalance), balanceBeforeGate, "payout gate blocks affiliate bonuses");
    await prisma.settings.update({ where: { id: "singleton" }, data: { payoutGateOn: true } });
  } finally {
    const ids = [b.id, c.id, d.id, a.id, root.id];
    await prisma.transaction.deleteMany({ where: { userId: { in: ids } } });
    await prisma.deposit.deleteMany({ where: { userId: { in: ids } } });
    await prisma.withdrawal.deleteMany({ where: { userId: { in: ids } } });
    await prisma.taskSubmission.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.delete({ where: { id: b.id } }).catch(() => undefined);
    await prisma.user.delete({ where: { id: c.id } }).catch(() => undefined);
    await prisma.user.delete({ where: { id: d.id } }).catch(() => undefined);
    await prisma.user.delete({ where: { id: a.id } }).catch(() => undefined);
    await prisma.user.delete({ where: { id: root.id } }).catch(() => undefined);
    await prisma.$disconnect();
  }
});
