import type { Prisma } from "@prisma/client";

export type TxKind = Prisma.TransactionUncheckedCreateInput["type"];

export async function creditWallet(
  tx: Prisma.TransactionClient,
  userId: string,
  amount: number,
  type: TxKind,
  reference?: string,
  relatedUserId?: string,
) {
  await tx.user.update({
    where: { id: userId },
    data: { walletBalance: { increment: amount } },
  });

  return tx.transaction.create({
    data: {
      userId,
      type,
      amount,
      status: "COMPLETED",
      reference,
      relatedUserId,
    },
  });
}
