import { Prisma } from "@prisma/client";

import { prisma } from "../prisma";
import { placeNode, type Placement } from "./placement";
import { distributeAffiliatePayouts } from "./payout";

export type ActivationResult = Placement & { activated: boolean; userId: string };

/**
 * Idempotent activation: places the user in the binary tree, flips isActive and
 * runs the affiliate/pair payouts inside one Serializable transaction.
 */
export async function activateUser(userId: string): Promise<ActivationResult> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const user = await tx.user.findUnique({
            where: { id: userId },
            select: { id: true, isActive: true, sponsorId: true },
          });

          if (!user) throw new Error(`User ${userId} does not exist`);

          if (user.isActive) {
            return {
              activated: false,
              userId: user.id,
              parentId: null,
              leg: null,
              depth: 0,
            } satisfies ActivationResult;
          }

          const placement = await placeNode(tx, user.sponsorId, user.id);

          await tx.user.update({
            where: { id: user.id },
            data: { isActive: true },
          });

          await distributeAffiliatePayouts(tx, user.id);

          return { activated: true, userId: user.id, ...placement } satisfies ActivationResult;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      const retryable =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";
      if (!retryable || attempt === 2) throw error;
    }
  }

  throw new Error(`Activation failed for ${userId}`);
}
