"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.isAdmin) throw new Error("Not authorised");
  return session.user;
}

const methodSchema = z.object({
  name: z.string().trim().min(2, "Give the method a name.").max(40),
  region: z.string().trim().min(2, "Pick a region.").max(40),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3,5}$/, "Use a short currency code such as PKR or USDT."),
  price: z.coerce.number().positive("The price must be above zero.").max(1_000_000),
  accountLabel: z.string().trim().min(2, "Name the account field.").max(40),
  accountName: z.string().trim().max(80).optional().default(""),
  accountValue: z.string().trim().max(120).optional().default(""),
  txIdHint: z.string().trim().max(120).optional().default(""),
  isEnabled: z.boolean().optional().default(true),
});

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function refresh() {
  revalidatePath("/admin/payments");
  revalidatePath("/deposit");
  revalidatePath("/dashboard/wallet");
}

export async function createPaymentMethod(input: z.input<typeof methodSchema>): Promise<Result> {
  await requireAdmin();
  const parsed = methodSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const base = slugify(parsed.data.name) || "method";
  let id = base;
  for (let attempt = 2; attempt < 20; attempt += 1) {
    const taken = await prisma.paymentMethod.findUnique({ where: { id }, select: { id: true } });
    if (!taken) break;
    id = `${base}-${attempt}`;
  }

  const max = await prisma.paymentMethod.aggregate({ _max: { sortOrder: true } });

  await prisma.paymentMethod.create({
    data: {
      id,
      name: parsed.data.name,
      region: parsed.data.region,
      currency: parsed.data.currency,
      price: parsed.data.price,
      accountLabel: parsed.data.accountLabel,
      accountName: parsed.data.accountName,
      accountValue: parsed.data.accountValue,
      txIdHint: parsed.data.txIdHint || null,
      isEnabled: parsed.data.isEnabled,
      sortOrder: (max._max.sortOrder ?? 0) + 1,
    },
  });

  refresh();
  return { ok: true, id };
}

export async function updatePaymentMethod(
  input: z.input<typeof methodSchema> & { id: string },
): Promise<Result> {
  await requireAdmin();
  const parsed = methodSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  if (!input.id) return { ok: false, error: "Unknown method." };

  const existing = await prisma.paymentMethod.findUnique({ where: { id: input.id }, select: { id: true, name: true } });
  if (!existing) return { ok: false, error: "That method no longer exists." };

  // Deposits store the display name, so a rename would detach them from their history.
  if (existing.name !== parsed.data.name) {
    const used = await prisma.deposit.count({ where: { gateway: existing.name } });
    if (used > 0) {
      return { ok: false, error: "This method already has deposits. Keep its current name and edit the other fields." };
    }
  }

  await prisma.paymentMethod.update({
    where: { id: input.id },
    data: {
      name: parsed.data.name,
      region: parsed.data.region,
      currency: parsed.data.currency,
      price: parsed.data.price,
      accountLabel: parsed.data.accountLabel,
      accountName: parsed.data.accountName,
      accountValue: parsed.data.accountValue,
      txIdHint: parsed.data.txIdHint || null,
      isEnabled: parsed.data.isEnabled,
    },
  });

  refresh();
  return { ok: true };
}

export async function setPaymentMethodEnabled(id: string, enabled: boolean): Promise<Result> {
  await requireAdmin();
  if (!id) return { ok: false, error: "Unknown method." };

  await prisma.paymentMethod.update({ where: { id }, data: { isEnabled: enabled } });
  refresh();
  return { ok: true };
}

export async function deletePaymentMethod(id: string): Promise<Result> {
  await requireAdmin();
  const method = await prisma.paymentMethod.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!method) return { ok: false, error: "That method no longer exists." };

  const used = await prisma.deposit.count({ where: { gateway: method.name } });
  if (used > 0) {
    return { ok: false, error: "This method has deposit history. Turn it off instead of deleting it." };
  }

  const remaining = await prisma.paymentMethod.count();
  if (remaining <= 1) return { ok: false, error: "Keep at least one deposit method available." };

  await prisma.paymentMethod.delete({ where: { id } });
  refresh();
  return { ok: true };
}
