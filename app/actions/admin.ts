"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { activateUser } from "@/lib/engine/activation";
import { SITE } from "@/lib/site";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    throw new Error("Not authorised");
  }
  return session.user;
}

function refreshAdmin() {
  revalidatePath("/admin");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/customers");
  revalidatePath("/admin/settings");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/wallet");
  // FIX: the landing page quotes payout and withdrawal settings, so it has to be purged too.
  revalidatePath("/");
}

export async function approveDeposit(depositId: string) {
  await requireAdmin();

  const deposit = await prisma.deposit.findUnique({
    where: { id: depositId },
    select: {
      id: true,
      userId: true,
      amount: true,
      gateway: true,
      verified: true,
      status: true,
    },
  });

  if (!deposit) return { ok: false as const, error: "Deposit not found." };
  if (deposit.verified || deposit.status === "APPROVED") return { ok: true as const, already: true };
  if (deposit.status === "REJECTED") {
    return { ok: false as const, error: "A rejected deposit can't be approved." };
  }

  const method = await prisma.paymentMethod.findFirst({
    where: { name: deposit.gateway },
    select: { currency: true, price: true },
  });
  const currency = method?.currency ?? "PKR";
  const amount = Number(deposit.amount);

  // Claim the row first: two admins clicking Approve can't credit the money twice.
  const claimed = await prisma.deposit.updateMany({
    where: { id: deposit.id, verified: false, status: "PENDING" },
    data: { verified: true, status: "APPROVED", verifiedAt: new Date() },
  });
  if (claimed.count === 0) return { ok: true as const, already: true };

  const pricePkr = SITE.membership.pkr;
  let activated = false;

  if (currency === "PKR") {
    // 1. The approved transfer lands in the wallet and is booked as revenue.
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: deposit.userId },
        data: { walletBalance: { increment: amount }, onboarded: true },
      });
      await tx.transaction.create({
        data: {
          userId: deposit.userId,
          type: "DEPOSIT",
          amount,
          status: "COMPLETED",
          reference: `DEP-${deposit.id.slice(-8).toUpperCase()}`,
        },
      });
    });

    // 2. If membership is not active yet and the balance covers it, charge it and activate.
    const fresh = await prisma.user.findUnique({
      where: { id: deposit.userId },
      select: { isActive: true, isSuspended: true, walletBalance: true },
    });

    if (fresh && !fresh.isActive && !fresh.isSuspended && Number(fresh.walletBalance) >= pricePkr) {
      const charged = await prisma.$transaction(async (tx) => {
        const current = await tx.user.findUnique({
          where: { id: deposit.userId },
          select: { isActive: true, walletBalance: true },
        });
        if (!current || current.isActive || Number(current.walletBalance) < pricePkr) return false;

        await tx.user.update({
          where: { id: deposit.userId },
          data: { walletBalance: { decrement: pricePkr } },
        });
        await tx.transaction.create({
          data: {
            userId: deposit.userId,
            type: "MEMBERSHIP",
            amount: -pricePkr,
            status: "COMPLETED",
            reference: "MEMBERSHIP-WALLET",
          },
        });
        return true;
      });

      if (charged) {
        await activateUser(deposit.userId);
        activated = true;
      }
    }
  } else {
    // Foreign-currency membership payment (UPI/Binance). No PKR conversion is configured,
    // so the transfer itself is the membership payment and is not added to the wallet.
    const fresh = await prisma.user.findUnique({
      where: { id: deposit.userId },
      select: { isActive: true, isSuspended: true },
    });
    if (fresh && !fresh.isActive && !fresh.isSuspended && amount >= Number(method?.price ?? 0)) {
      await activateUser(deposit.userId);
      activated = true;
    }
    await prisma.user.update({ where: { id: deposit.userId }, data: { onboarded: true } });
  }

  refreshAdmin();
  revalidatePath("/dashboard/wallet");
  return { ok: true as const, activated };
}

export async function rejectDeposit(depositId: string) {
  await requireAdmin();

  const deposit = await prisma.deposit.findUnique({
    where: { id: depositId },
    select: { id: true, verified: true },
  });

  if (!deposit) return { ok: false as const, error: "Deposit not found." };
  if (deposit.verified) return { ok: false as const, error: "An approved deposit can't be rejected." };

  await prisma.deposit.update({
    where: { id: deposit.id },
    data: { status: "REJECTED" },
  });

  refreshAdmin();
  return { ok: true as const };
}

const adjustSchema = z.object({
  userId: z.string().min(1),
  amount: z.coerce.number().refine((value) => value !== 0, "Amount can't be zero."),
  reason: z.string().trim().min(2).max(200),
});

export async function adjustFunds(input: z.input<typeof adjustSchema>) {
  const admin = await requireAdmin();
  const parsed = adjustSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid adjustment." };

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: parsed.data.userId },
      select: { id: true, walletBalance: true },
    });
    if (!user) throw new Error("User not found");

    const next = Number(user.walletBalance) + parsed.data.amount;
    if (next < 0) throw new Error("Balance can't go negative");

    await tx.user.update({
      where: { id: user.id },
      data: { walletBalance: { increment: parsed.data.amount } },
    });

    await tx.transaction.create({
      data: {
        userId: user.id,
        type: "ADJUSTMENT",
        amount: parsed.data.amount,
        status: "COMPLETED",
        reference: `ADJ-${admin.id.slice(-6)}-${Date.now()}`,
        relatedUserId: admin.id,
      },
    });
  });

  refreshAdmin();
  return { ok: true as const };
}

export async function suspendUser(userId: string, suspend: boolean) {
  const admin = await requireAdmin();

  if (typeof userId !== "string" || userId.length === 0) {
    return { ok: false as const, error: "Unknown account." };
  }
  if (userId === admin.id) {
    return { ok: false as const, error: "You can't suspend your own account." };
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, isAdmin: true },
  });
  if (!target) return { ok: false as const, error: "Account not found." };

  if (suspend && target.isAdmin) {
    const activeAdmins = await prisma.user.count({ where: { isAdmin: true, isSuspended: false } });
    if (activeAdmins <= 1) {
      return { ok: false as const, error: "This is the only active admin. Promote another admin first." };
    }
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isSuspended: suspend },
    select: { isActive: true, isSuspended: true },
  });
  refreshAdmin();
  const status: "suspended" | "active" | "inactive" = updated.isSuspended
    ? "suspended"
    : updated.isActive
      ? "active"
      : "inactive";
  return { ok: true as const, status };
}

const roleSchema = z.enum(["user", "agent", "admin"]);

export async function promoteUser(userId: string, role: "user" | "agent" | "admin") {
  await requireAdmin();
  const parsed = roleSchema.safeParse(role);
  if (!parsed.success) return { ok: false as const, error: "Unknown role." };

  await prisma.user.update({
    where: { id: userId },
    data: {
      isAgent: parsed.data === "agent",
      isAdmin: parsed.data === "admin",
    },
  });

  refreshAdmin();
  return { ok: true as const };
}

const settingsSchema = z.object({
  l1Bonus: z.coerce.number().min(0).max(1_000_000),
  l2Bonus: z.coerce.number().min(0).max(1_000_000),
  l3Bonus: z.coerce.number().min(0).max(1_000_000),
  l4Bonus: z.coerce.number().min(0).max(1_000_000),
  l5Bonus: z.coerce.number().min(0).max(1_000_000),
  pairBonus: z.coerce.number().min(0).max(1_000_000),
  withdrawalMin: z.coerce.number().min(1).max(1_000_000),
  maxWithdrawal: z.coerce.number().min(1).max(10_000_000),
  payoutGateOn: z.boolean(),
  enabledGateways: z.array(z.string().min(1)).min(1),
});

export async function updateSettings(input: z.input<typeof settingsSchema>) {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid settings." };

  const {
    l1Bonus,
    l2Bonus,
    l3Bonus,
    l4Bonus,
    l5Bonus,
    pairBonus,
    withdrawalMin,
    maxWithdrawal,
    payoutGateOn,
    enabledGateways,
  } = parsed.data;

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: {
      l1Bonus,
      l2Bonus,
      l3Bonus,
      l4Bonus,
      l5Bonus,
      pairBonus,
      withdrawalMin,
      maxWithdrawal,
      payoutGateOn,
      enabledGateways,
    },
    create: {
      id: "singleton",
      l1Bonus,
      l2Bonus,
      l3Bonus,
      l4Bonus,
      l5Bonus,
      pairBonus,
      withdrawalMin,
      maxWithdrawal,
      payoutGateOn,
      enabledGateways,
    },
  });

  refreshAdmin();
  return { ok: true as const };
}

export async function updateGateways(enabledGateways: string[]) {
  await requireAdmin();

  const parsed = z.array(z.string().min(1)).min(1).safeParse(enabledGateways);
  if (!parsed.success) {
    return { ok: false as const, error: "Keep at least one gateway enabled." };
  }

  const unique = Array.from(new Set(parsed.data));

  await prisma.settings.upsert({
    where: { id: "singleton" },
    update: { enabledGateways: unique },
    create: { id: "singleton", enabledGateways: unique },
  });

  refreshAdmin();
  return { ok: true as const };
}

/**
 * Removes admin access from one user without touching their member account or agent status.
 * Refuses to remove your own access, or the last remaining admin.
 */
export async function revokeAdmin(userId: string) {
  const me = await requireAdmin();
  if (typeof userId !== "string" || userId.length === 0) return { ok: false as const, error: "Unknown user." };
  if (userId === me.id) return { ok: false as const, error: "You can't remove your own admin access." };

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { isAdmin: true } });
  if (!target?.isAdmin) return { ok: false as const, error: "That user isn't an admin." };

  const adminCount = await prisma.user.count({ where: { isAdmin: true } });
  if (adminCount <= 1) return { ok: false as const, error: "At least one admin has to remain." };

  await prisma.user.update({ where: { id: userId }, data: { isAdmin: false } });

  revalidatePath("/admin/admins");
  refreshAdmin();
  return { ok: true as const };
}

/* ---------------------------------- KYC ----------------------------------- */

export async function approveKyc(submissionId: string) {
  const admin = await requireAdmin();
  if (typeof submissionId !== "string" || submissionId.length === 0) {
    return { ok: false as const, error: "Unknown submission." };
  }

  const submission = await prisma.kycSubmission.findUnique({
    where: { id: submissionId },
    select: { id: true, userId: true, status: true },
  });
  if (!submission) return { ok: false as const, error: "Submission not found." };
  if (submission.status === "APPROVED") return { ok: true as const };

  await prisma.$transaction([
    prisma.kycSubmission.update({
      where: { id: submission.id },
      data: { status: "APPROVED", reviewedAt: new Date(), reviewedById: admin.id, reviewNote: null },
    }),
    prisma.user.update({ where: { id: submission.userId }, data: { kycStatus: "APPROVED" } }),
  ]);

  revalidatePath("/admin/kyc");
  revalidatePath("/dashboard/settings");
  return { ok: true as const };
}

export async function rejectKyc(input: { submissionId: string; note: string }) {
  const admin = await requireAdmin();
  const parsed = z
    .object({
      submissionId: z.string().min(1),
      note: z.string().trim().min(3, "Tell the member what to fix.").max(300),
    })
    .safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid review." };
  }

  const submission = await prisma.kycSubmission.findUnique({
    where: { id: parsed.data.submissionId },
    select: { id: true, userId: true, status: true },
  });
  if (!submission) return { ok: false as const, error: "Submission not found." };
  if (submission.status === "APPROVED") {
    return { ok: false as const, error: "An approved verification can't be rejected." };
  }

  await prisma.$transaction([
    prisma.kycSubmission.update({
      where: { id: submission.id },
      data: { status: "REJECTED", reviewedAt: new Date(), reviewedById: admin.id, reviewNote: parsed.data.note },
    }),
    prisma.user.update({ where: { id: submission.userId }, data: { kycStatus: "REJECTED" } }),
  ]);

  revalidatePath("/admin/kyc");
  revalidatePath("/dashboard/settings");
  return { ok: true as const };
}

/* ------------------------------- Withdrawals ------------------------------- */

export async function approveWithdrawal(withdrawalId: string) {
  await requireAdmin();
  if (typeof withdrawalId !== "string" || withdrawalId.length === 0) {
    return { ok: false as const, error: "Unknown withdrawal." };
  }

  const withdrawal = await prisma.withdrawal.findUnique({
    where: { id: withdrawalId },
    select: { id: true, status: true, transactionId: true },
  });
  if (!withdrawal) return { ok: false as const, error: "Withdrawal not found." };
  if (withdrawal.status !== "PENDING") {
    return { ok: false as const, error: "That request has already been processed." };
  }

  await prisma.$transaction([
    prisma.withdrawal.update({ where: { id: withdrawal.id }, data: { status: "COMPLETED" } }),
    ...(withdrawal.transactionId
      ? [
          prisma.transaction.update({
            where: { id: withdrawal.transactionId },
            data: { status: "COMPLETED" },
          }),
        ]
      : []),
  ]);

  revalidatePath("/admin/withdrawals");
  revalidatePath("/dashboard/wallet");
  return { ok: true as const };
}

export async function rejectWithdrawal(input: { withdrawalId: string; note?: string }) {
  await requireAdmin();
  const withdrawal = await prisma.withdrawal.findUnique({
    where: { id: input.withdrawalId },
    select: { id: true, userId: true, amount: true, status: true, transactionId: true },
  });
  if (!withdrawal) return { ok: false as const, error: "Withdrawal not found." };
  if (withdrawal.status !== "PENDING") {
    return { ok: false as const, error: "That request has already been processed." };
  }

  // The money was held when the request was made, so rejecting puts it back.
  await prisma.$transaction([
    prisma.withdrawal.update({ where: { id: withdrawal.id }, data: { status: "REJECTED" } }),
    ...(withdrawal.transactionId
      ? [
          prisma.transaction.update({
            where: { id: withdrawal.transactionId },
            data: { status: "REJECTED" },
          }),
        ]
      : []),
    prisma.user.update({
      where: { id: withdrawal.userId },
      data: { walletBalance: { increment: withdrawal.amount } },
    }),
  ]);

  revalidatePath("/admin/withdrawals");
  revalidatePath("/dashboard/wallet");
  return { ok: true as const };
}

/**
 * Grants Premium membership from the admin panel (comped access, offline payment, support fix).
 * Runs the same activation engine as a real payment, so the tree and uplines stay correct.
 */
export async function activateUserByAdmin(userId: string) {
  await requireAdmin();
  if (typeof userId !== "string" || userId.length === 0) {
    return { ok: false as const, error: "Unknown account." };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, isActive: true, isSuspended: true },
  });
  if (!user) return { ok: false as const, error: "Account not found." };
  if (user.isSuspended) {
    return { ok: false as const, error: "Reactivate the account before giving it membership." };
  }
  if (user.isActive) return { ok: true as const, status: "active" as const };

  await activateUser(user.id);
  await prisma.user.update({ where: { id: user.id }, data: { onboarded: true } });

  refreshAdmin();
  return { ok: true as const, status: "active" as const };
}

/* ------------------------------ Manual deposits ---------------------------- */

const manualDepositSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter the member's email.")),
  gateway: z.string().trim().min(2, "Choose a method.").max(40),
  amount: z.coerce.number().positive("Enter an amount above zero.").max(1_000_000),
  txRef: z.string().trim().max(64).optional().default(""),
});

/**
 * Records a payment the platform received outside the member form (cash, bank transfer,
 * a correction). It is created as pending and immediately approved through the normal
 * path, so wallet credit and membership activation behave exactly like a member deposit.
 */
export async function createManualDeposit(input: z.input<typeof manualDepositSchema>) {
  await requireAdmin();
  const parsed = manualDepositSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, isSuspended: true },
  });
  if (!user) return { ok: false as const, error: "No member with that email." };
  if (user.isSuspended) return { ok: false as const, error: "That account is suspended." };

  let txRef = parsed.data.txRef || `MANUAL-${Date.now().toString(36).toUpperCase()}`;
  if (!parsed.data.txRef) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const taken = await prisma.deposit.findUnique({ where: { txRef }, select: { id: true } });
      if (!taken) break;
      txRef = `MANUAL-${Date.now().toString(36).toUpperCase()}-${attempt + 1}`;
    }
  }

  const created = await prisma.deposit.create({
    data: {
      userId: user.id,
      gateway: parsed.data.gateway,
      amount: parsed.data.amount,
      txRef,
      verified: false,
      status: "PENDING",
    },
    select: { id: true },
  });

  const approved = await approveDeposit(created.id);
  if (!approved.ok) {
    await prisma.deposit.delete({ where: { id: created.id } });
    return { ok: false as const, error: approved.error };
  }

  revalidatePath("/admin/payments");
  return { ok: true as const, id: created.id };
}

/**
 * Reverses an approved deposit: the wallet credit is taken back and the ledger row is
 * marked rejected. Blocked when the member has already spent the money. Membership that
 * was activated by the deposit is not revoked here — that is a separate decision.
 */
export async function voidDeposit(depositId: string) {
  await requireAdmin();
  if (typeof depositId !== "string" || depositId.length === 0) {
    return { ok: false as const, error: "Unknown deposit." };
  }

  const deposit = await prisma.deposit.findUnique({
    where: { id: depositId },
    select: { id: true, userId: true, gateway: true, amount: true, status: true },
  });
  if (!deposit) return { ok: false as const, error: "Deposit not found." };
  if (deposit.status !== "APPROVED") {
    return { ok: false as const, error: "Only an approved deposit can be voided. Reject pending ones instead." };
  }

  const method = await prisma.paymentMethod.findFirst({
    where: { name: deposit.gateway },
    select: { currency: true },
  });
  const currency = method?.currency ?? "PKR";
  const amount = Number(deposit.amount);

  if (currency === "PKR") {
    const user = await prisma.user.findUnique({
      where: { id: deposit.userId },
      select: { walletBalance: true },
    });
    if (!user || Number(user.walletBalance) < amount) {
      return {
        ok: false as const,
        error: "The member's balance is below this deposit, so the money has already been used. Adjust the balance manually instead.",
      };
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: deposit.userId }, data: { walletBalance: { decrement: amount } } }),
      prisma.deposit.update({ where: { id: deposit.id }, data: { status: "REJECTED", verified: false } }),
      prisma.transaction.updateMany({
        where: {
          userId: deposit.userId,
          type: "DEPOSIT",
          reference: `DEP-${deposit.id.slice(-8).toUpperCase()}`,
        },
        data: { status: "REJECTED" },
      }),
    ]);
  } else {
    // Foreign-currency deposits were never added to the PKR wallet.
    await prisma.deposit.update({ where: { id: deposit.id }, data: { status: "REJECTED", verified: false } });
  }

  revalidatePath("/admin/payments");
  revalidatePath("/dashboard/wallet");
  return { ok: true as const };
}
