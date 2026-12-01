import { prisma } from "@/lib/prisma";

export async function descendantCount(rootId: string): Promise<number> {
  let frontier = [rootId];
  let total = 0;

  while (frontier.length > 0 && total < 100_000) {
    const children = await prisma.user.findMany({
      where: { parentId: { in: frontier } },
      select: { id: true },
    });
    frontier = children.map((child) => child.id);
    total += frontier.length;
  }

  return total;
}

/** Active (paid, not suspended) members anywhere below `rootId`. */
export async function activeDescendantCount(rootId: string): Promise<number> {
  let frontier = [rootId];
  let total = 0;

  while (frontier.length > 0 && total < 100_000) {
    const children = await prisma.user.findMany({
      where: { parentId: { in: frontier } },
      select: { id: true, isActive: true, isSuspended: true },
    });
    frontier = children.map((child) => child.id);
    total += children.filter((child) => child.isActive && !child.isSuspended).length;
  }

  return total;
}
