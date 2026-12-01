"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const submitSchema = z.object({
  taskId: z.string().min(1),
  // Only files stored by our own /api/upload route are accepted as proof.
  proofUrl: z.string().regex(/^\/uploads\/[A-Za-z0-9-]+\.(png|jpe?g|webp|pdf)$/, "Upload the proof again."),
});

/**
 * Records a member's proof for a task. The reward is credited later, when an admin approves it.
 * A member can't have two open (pending) or approved submissions for the same task.
 */
export async function submitTaskProof(input: z.input<typeof submitSchema>) {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "Please sign in again." };

  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid submission." };

  const member = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isActive: true, isSuspended: true },
  });
  if (!member?.isActive || member.isSuspended) {
    return { ok: false as const, error: "Activate Premium membership before submitting task proof." };
  }

  const task = await prisma.task.findUnique({ where: { id: parsed.data.taskId }, select: { isActive: true } });
  if (!task?.isActive) return { ok: false as const, error: "This task is no longer available." };

  const existing = await prisma.taskSubmission.findFirst({
    where: { taskId: parsed.data.taskId, userId: session.user.id, status: { in: ["PENDING", "COMPLETED"] } },
    select: { status: true },
  });
  if (existing) {
    return {
      ok: false as const,
      error: existing.status === "PENDING" ? "You've already sent proof for this task." : "You've already completed this task.",
    };
  }

  await prisma.taskSubmission.create({
    data: { taskId: parsed.data.taskId, userId: session.user.id, proofUrl: parsed.data.proofUrl },
  });

  revalidatePath("/dashboard/tasks");
  return { ok: true as const };
}
