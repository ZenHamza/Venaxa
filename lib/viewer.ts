import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/** The signed-in user as the app chrome (topbars, menus) needs to show them. */
export type Viewer = {
  name: string;
  email: string;
  referralCode: string;
  walletBalance: number;
  isAdmin: boolean;
  isSuspended: boolean;
  isActive: boolean;
};

/** Read-only lookup for the layouts. Returns null when there is no session. */
export async function getViewer(): Promise<Viewer | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      fullName: true,
      email: true,
      referralCode: true,
      walletBalance: true,
      isAdmin: true,
      isSuspended: true,
      isActive: true,
    },
  });
  if (!user) return null;

  return {
    name: user.fullName,
    email: user.email,
    referralCode: user.referralCode,
    walletBalance: Number(user.walletBalance),
    isAdmin: user.isAdmin,
    isSuspended: user.isSuspended,
    isActive: user.isActive,
  };
}
