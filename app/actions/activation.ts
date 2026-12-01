"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { activateUser } from "@/lib/engine/activation";
import { SITE } from "@/lib/site";
import { formatAmount } from "@/lib/format";

type Result = { ok: true; activated: boolean } | { ok: false; error: string };

/**
 * Buys Premium membership from the wallet balance and activates the account immediately.
 * Membership is a single PKR price; the debit and the revenue transaction commit together,
 * and a failed activation refunds the debit.
 */
export async function activateWithWallet(): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Please sign in again." };

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, isActive: true, isSuspended: true, walletBalance: true },
  });
  if (!user) return { ok: false, error: "Please sign in again." };
  if (user.isSuspended) return { ok: false, error: "This account is suspended. Contact support." };
  if (user.isActive) return { ok: true, activated: false };

  const price = SITE.membership.pkr;
  const balance = Number(user.walletBalance);
  if (balance < price) {
    return {
      ok: false,
      error: `You need PKR ${formatAmount(price - balance)} more. Add funds with a deposit and try again.`,
    };
  }

  // Debit first, in its own transaction, so two clicks can't spend the same balance.
  const debited = await prisma.$transaction(async (tx) => {
    const fresh = await tx.user.findUnique({
      where: { id: user.id },
      select: { walletBalance: true, isActive: true },
    });
    if (!fresh || fresh.isActive) return false;
    if (Number(fresh.walletBalance) < price) return false;

    await tx.user.update({
      where: { id: user.id },
      data: { walletBalance: { decrement: price } },
    });
    await tx.transaction.create({
      data: {
        userId: user.id,
        type: "MEMBERSHIP",
        amount: -price,
        status: "COMPLETED",
        reference: "MEMBERSHIP-WALLET",
      },
    });
    return true;
  });

  if (!debited) {
    const again = await prisma.user.findUnique({ where: { id: user.id }, select: { walletBalance: true, isActive: true } });
    if (again?.isActive) return { ok: true, activated: false };
    return { ok: false, error: "Your balance changed. Refresh and try again." };
  }

  try {
    const result = await activateUser(user.id);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/courses");
    revalidatePath("/dashboard/tasks");
    revalidatePath("/dashboard/wallet");
    revalidatePath("/dashboard/network");
    revalidatePath("/deposit");
    revalidatePath("/admin");
    return { ok: true, activated: result.activated };
  } catch {
    // Activation failed: give the money back and remove the revenue row.
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { walletBalance: { increment: price } } }),
      prisma.transaction.deleteMany({
        where: { userId: user.id, reference: "MEMBERSHIP-WALLET", type: "MEMBERSHIP" },
      }),
    ]);
    return { ok: false, error: "We couldn't activate the account. Your balance was refunded — please try again." };
  }
}
