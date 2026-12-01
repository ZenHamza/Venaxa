import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const bodySchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(72),
});

/**
 * Tells the sign-in form whether to ask for a one-time code before calling signIn().
 * The password is checked here and again inside authorize(); no session is created here.
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ requires2fa: false });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { passwordHash: true, twoFactorEnabled: true, isSuspended: true },
  });

  // Unknown email, wrong password and suspended accounts all look the same.
  if (!user?.passwordHash || user.isSuspended) return NextResponse.json({ requires2fa: false });

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) return NextResponse.json({ requires2fa: false });

  return NextResponse.json({ requires2fa: user.twoFactorEnabled });
}
