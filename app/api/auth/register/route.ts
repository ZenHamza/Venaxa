import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { newReferralCode } from "@/lib/referral";

const bodySchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(72),
  referralCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{4,16}$/)
    .optional()
    .or(z.literal("")),
});

async function allocateReferralCode(): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = newReferralCode();
    const taken = await prisma.user.findUnique({ where: { referralCode: code }, select: { id: true } });
    if (!taken) return code;
  }
  throw new Error("Could not allocate a referral code");
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: z.flattenError(parsed.error).fieldErrors },
      { status: 422 },
    );
  }

  const { fullName, email, password, referralCode } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
  }

  let sponsorId: string | null = null;
  if (referralCode) {
    const sponsor = await prisma.user.findUnique({ where: { referralCode }, select: { id: true } });
    if (!sponsor) {
      return NextResponse.json({ error: "That referral code does not exist." }, { status: 422 });
    }
    sponsorId = sponsor.id;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      passwordHash,
      provider: "credentials",
      referralCode: await allocateReferralCode(),
      sponsorId,
      isActive: false,
      onboarded: false,
    },
    select: { id: true, referralCode: true },
  });

  return NextResponse.json({ id: user.id, referralCode: user.referralCode }, { status: 201 });
}
