"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const withdrawalSchema = z.object({
  method: z.string().trim().min(2).max(40),
  accountName: z.string().trim().min(3, "Enter the name on the account.").max(80),
  accountNo: z.string().trim().min(3).max(120),
  amount: z.coerce.number().positive().max(10_000_000),
});

export type WithdrawalInput = z.input<typeof withdrawalSchema>;
export type WithdrawalResult = { ok: true; id: string } | { ok: false; error: string };

export async function requestWithdrawal(input: WithdrawalInput): Promise<WithdrawalResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "You need to sign in first." };
  }

  const parsed = withdrawalSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the account details and amount." };
  }

  const [settings, account] = await Promise.all([
    prisma.settings.findUnique({ where: { id: "singleton" } }),
    prisma.user.findUnique({ where: { id: session.user.id }, select: { kycStatus: true, isAdmin: true } }),
  ]);

  // KYC gates money leaving the platform. Admins are the reviewers, so they are exempt.
  if (!account?.isAdmin && account?.kycStatus !== "APPROVED") {
    return {
      ok: false,
      error: "Verify your identity in Settings before requesting a withdrawal.",
    };
  }

  const minimum = Number(settings?.withdrawalMin ?? 500);
  const maximum = Number(settings?.maxWithdrawal ?? 100_000);
  const amount = Math.round(parsed.data.amount);

  if (amount < minimum) {
    return { ok: false, error: `The minimum withdrawal is PKR ${minimum.toLocaleString("en-PK")}.` };
  }
  if (amount > maximum) {
    return { ok: false, error: `The maximum withdrawal is PKR ${maximum.toLocaleString("en-PK")}.` };
  }

  try {
    const withdrawal = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: session.user.id },
        select: { walletBalance: true },
      });
      if (!user) throw new Error("USER_NOT_FOUND");
      if (Number(user.walletBalance) < amount) throw new Error("INSUFFICIENT_FUNDS");

      await tx.user.update({
        where: { id: session.user.id },
        data: { walletBalance: { decrement: amount } },
      });

      const created = await tx.withdrawal.create({
        data: {
          userId: session.user.id,
          method: parsed.data.method,
          accountName: parsed.data.accountName,
          accountNo: parsed.data.accountNo,
          amount,
          status: "PENDING",
        },
        select: { id: true },
      });

      await tx.transaction.create({
        data: {
          userId: session.user.id,
          type: "WITHDRAWAL",
          amount: -amount,
          status: "PENDING",
          reference: `WD-${created.id.slice(-8).toUpperCase()}`,
        },
      });

      return created;
    });

    revalidatePath("/dashboard/wallet");
    return { ok: true, id: withdrawal.id };
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_FUNDS") {
      return { ok: false, error: "That is more than your available balance." };
    }
    return { ok: false, error: "Couldn't submit the withdrawal. Try again." };
  }
}
