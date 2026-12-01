import type { Prisma } from "@prisma/client";

export type Placement = {
  parentId: string | null;
  leg: "LEFT" | "RIGHT" | null;
  depth: number;
};

/**
 * Breadth-first binary placement. The sponsor is the first node examined; from
 * there we fill LEFT before RIGHT and walk level by level until a free slot opens.
 */
export async function placeNode(
  tx: Prisma.TransactionClient,
  sponsorId: string | null,
  newUserId: string,
): Promise<Placement> {
  if (!sponsorId) {
    await tx.user.update({
      where: { id: newUserId },
      data: { parentId: null, leg: null, depth: 0 },
    });
    return { parentId: null, leg: null, depth: 0 };
  }

  const sponsor = await tx.user.findUnique({
    where: { id: sponsorId },
    select: { id: true, depth: true },
  });

  if (!sponsor) {
    throw new Error(`Sponsor ${sponsorId} does not exist`);
  }

  const queue: { id: string; depth: number }[] = [{ id: sponsor.id, depth: sponsor.depth }];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const node = queue.shift()!;
    if (visited.has(node.id)) continue;
    visited.add(node.id);

    const children = await tx.user.findMany({
      where: { parentId: node.id },
      select: { id: true, leg: true, depth: true },
    });

    const left = children.find((child) => child.leg === "LEFT");
    const right = children.find((child) => child.leg === "RIGHT");

    if (!left) {
      return commitPlacement(tx, newUserId, node.id, "LEFT", node.depth + 1);
    }

    if (!right) {
      return commitPlacement(tx, newUserId, node.id, "RIGHT", node.depth + 1);
    }

    queue.push({ id: left.id, depth: left.depth });
    queue.push({ id: right.id, depth: right.depth });
  }

  throw new Error("No free slot found in the sponsor's binary tree");
}

async function commitPlacement(
  tx: Prisma.TransactionClient,
  newUserId: string,
  parentId: string,
  leg: "LEFT" | "RIGHT",
  depth: number,
): Promise<Placement> {
  await tx.user.update({
    where: { id: newUserId },
    data: { parentId, leg, depth },
  });
  return { parentId, leg, depth };
}
