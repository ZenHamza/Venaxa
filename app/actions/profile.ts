"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import QRCode from "qrcode";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  createBackupCodes,
  createTotpSecret,
  hashBackupCodes,
  matchBackupCode,
  totpUri,
  verifyTotp,
} from "@/lib/two-factor";

type Result = { ok: true } | { ok: false; error: string };
type TwoFactorStart = { ok: true; secret: string; qr: string } | { ok: false; error: string };

async function currentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({ where: { id: session.user.id } });
}

/* --------------------------------- Profile -------------------------------- */

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80, "That name is too long."),
  phoneNumber: z
    .string()
    .trim()
    .max(24, "That number is too long.")
    .regex(/^[+0-9][0-9 ()-]{6,23}$/, "Use digits, spaces, +, - or parentheses.")
    .or(z.literal("")),
});

export async function updateProfile(input: z.input<typeof profileSchema>): Promise<Result> {
  const user = await currentUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  await prisma.user.update({
    where: { id: user.id },
    data: { fullName: parsed.data.fullName, phoneNumber: parsed.data.phoneNumber || null },
  });

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard");
  return { ok: true };
}

/* -------------------------------- Password -------------------------------- */

const passwordSchema = z
  .object({
    currentPassword: z.string().max(72).optional().default(""),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(72, "That password is too long.")
      .regex(/[a-zA-Z]/, "Include at least one letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "The passwords don't match.", path: ["confirmPassword"] });

export async function changePassword(input: z.input<typeof passwordSchema>): Promise<Result> {
  const user = await currentUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  // Accounts created through Google start without a password; setting one lets the same
  // account sign in both ways. Existing passwords must be confirmed first.
  if (user.passwordHash) {
    const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!valid) return { ok: false, error: "Your current password is incorrect." };
  }

  const sameAsOld = user.passwordHash ? await bcrypt.compare(parsed.data.newPassword, user.passwordHash) : false;
  if (sameAsOld) return { ok: false, error: "Choose a password you haven't used here before." };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10) },
  });

  return { ok: true };
}

/* ------------------------------- Two-factor ------------------------------- */

export async function startTwoFactor(): Promise<TwoFactorStart> {
  const user = await currentUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  if (user.twoFactorEnabled) return { ok: false, error: "Two-factor authentication is already on." };

  const secret = createTotpSecret();
  await prisma.user.update({ where: { id: user.id }, data: { twoFactorSecret: secret } });

  const qr = await QRCode.toDataURL(totpUri(user.email, secret), {
    margin: 1,
    width: 240,
    color: { dark: "#0B0B0C", light: "#FFFFFF" },
  });

  return { ok: true, secret, qr };
}

export async function confirmTwoFactor(input: { code: string }): Promise<Result & { backupCodes?: string[] }> {
  const user = await currentUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  if (!user.twoFactorSecret) return { ok: false, error: "Start the setup again." };

  if (!verifyTotp(user.twoFactorSecret, input.code ?? "")) {
    return { ok: false, error: "That code isn't valid. Check your authenticator and try again." };
  }

  const backupCodes = createBackupCodes();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      twoFactorEnabled: true,
      backupCodes: await hashBackupCodes(backupCodes),
    },
  });

  return { ok: true, backupCodes };
}

export async function disableTwoFactor(input: { code: string }): Promise<Result> {
  const user = await currentUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  if (!user.twoFactorEnabled || !user.twoFactorSecret) return { ok: true };

  const validTotp = verifyTotp(user.twoFactorSecret, input.code ?? "");
  const backupIndex = validTotp ? -1 : await matchBackupCode(user.backupCodes, input.code ?? "");
  if (!validTotp && backupIndex === -1) {
    return { ok: false, error: "Enter a current authenticator code or one of your recovery codes." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: false, twoFactorSecret: null, backupCodes: [] },
  });

  return { ok: true };
}

export async function regenerateBackupCodes(input: { code: string }): Promise<Result & { backupCodes?: string[] }> {
  const user = await currentUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  if (!user.twoFactorEnabled || !user.twoFactorSecret) return { ok: false, error: "Two-factor authentication is off." };
  if (!verifyTotp(user.twoFactorSecret, input.code ?? "")) {
    return { ok: false, error: "Enter a current authenticator code." };
  }

  const backupCodes = createBackupCodes();
  await prisma.user.update({
    where: { id: user.id },
    data: { backupCodes: await hashBackupCodes(backupCodes) },
  });
  return { ok: true, backupCodes };
}

/* ---------------------------------- KYC ---------------------------------- */

const kycSchema = z.object({
  fullName: z.string().trim().min(3, "Enter your full legal name.").max(80),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth."),
  documentType: z.enum(["CNIC", "Passport", "National ID", "Driving licence"]),
  documentNumber: z.string().trim().min(4, "Enter the document number.").max(40),
  frontUrl: z.string().regex(/^\/uploads\/[A-Za-z0-9-]+\.(png|jpe?g|webp|pdf)$/, "Upload the front of your document."),
  backUrl: z
    .string()
    .regex(/^\/uploads\/[A-Za-z0-9-]+\.(png|jpe?g|webp|pdf)$/)
    .or(z.literal(""))
    .optional(),
  selfieUrl: z.string().regex(/^\/uploads\/[A-Za-z0-9-]+\.(png|jpe?g|webp|pdf)$/, "Upload a photo of yourself."),
});

export async function submitKyc(input: z.input<typeof kycSchema>): Promise<Result> {
  const user = await currentUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  if (user.kycStatus === "APPROVED") return { ok: false, error: "Your identity is already verified." };
  if (user.kycStatus === "PENDING") return { ok: false, error: "Your documents are already under review." };

  const parsed = kycSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const dob = new Date(`${parsed.data.dateOfBirth}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return { ok: false, error: "Enter a valid date of birth." };
  const age = (Date.now() - dob.getTime()) / (365.25 * 86_400_000);
  if (age < 18) return { ok: false, error: "You must be at least 18 to verify your identity." };
  if (age > 120) return { ok: false, error: "Enter a valid date of birth." };

  await prisma.$transaction([
    prisma.kycSubmission.create({
      data: {
        userId: user.id,
        fullName: parsed.data.fullName,
        dateOfBirth: dob,
        documentType: parsed.data.documentType,
        documentNumber: parsed.data.documentNumber,
        frontUrl: parsed.data.frontUrl,
        backUrl: parsed.data.backUrl || null,
        selfieUrl: parsed.data.selfieUrl,
      },
    }),
    prisma.user.update({ where: { id: user.id }, data: { kycStatus: "PENDING" } }),
  ]);

  revalidatePath("/dashboard/settings");
  revalidatePath("/admin/kyc");
  return { ok: true };
}
