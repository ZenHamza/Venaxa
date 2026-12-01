"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const depositSchema = z.object({
  gateway: z.string().trim().min(2).max(40),
  amount: z.coerce.number().positive().max(1_000_000),
  txRef: z.string().trim().min(6).max(64).regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers or dashes."),
  receiptUrl: z.string().trim().max(500).optional(),
});

export type SubmitDepositInput = z.input<typeof depositSchema>;
export type SubmitDepositResult = { ok: true; id: string } | { ok: false; error: string };

export async function submitDeposit(input: SubmitDepositInput): Promise<SubmitDepositResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "You need to sign in first." };
  }

  const parsed = depositSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the payment details and try again." };
  }

  const duplicate = await prisma.deposit.findUnique({
    where: { txRef: parsed.data.txRef },
    select: { id: true },
  });
  if (duplicate) {
    return { ok: false, error: "That transaction ID has already been submitted." };
  }

  const deposit = await prisma.deposit.create({
    data: {
      userId: session.user.id,
      gateway: parsed.data.gateway,
      amount: parsed.data.amount,
      txRef: parsed.data.txRef,
      receiptUrl: parsed.data.receiptUrl,
      verified: false,
      status: "PENDING",
    },
    select: { id: true },
  });

  revalidatePath("/deposit");
  revalidatePath("/dashboard/wallet");
  revalidatePath("/admin/payments");

  return { ok: true, id: deposit.id };
}
