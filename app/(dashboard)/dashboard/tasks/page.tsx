import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";
import { TasksView, type MemberTask } from "@/components/dashboard/tasks/TasksView";
import { MembershipGate } from "@/components/dashboard/membership/MembershipGate";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard/tasks");

  const account = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isActive: true, walletBalance: true },
  });
  if (!account) redirect("/login");

  if (!account.isActive) {
    return (
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Tasks</h1>
          <p className="text-sm text-muted-foreground">The paid task marketplace opens with Premium membership.</p>
        </header>
        <MembershipGate
          title="Unlock the task marketplace"
          description="Members pick up paid micro-tasks, submit proof and get credited once it's approved."
          price={SITE.membership.pkr}
          balance={Number(account.walletBalance)}
        />
      </div>
    );
  }

  // Real tasks plus this member's latest submission for each (was mock data).
  const tasks = await prisma.task.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      reward: true,
      url: true,
      submissions: {
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true },
      },
    },
  });

  const memberTasks: MemberTask[] = tasks.map((task) => {
    const latest = task.submissions[0]?.status;
    return {
      id: task.id,
      title: task.title,
      description: task.description,
      reward: Number(task.reward),
      url: task.url,
      status: latest === "PENDING" ? "pending" : latest === "COMPLETED" ? "completed" : "available",
      rejected: latest === "REJECTED",
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Tasks</h1>
        <p className="text-sm text-muted-foreground">
          Finish a task, upload proof, and the reward lands in your wallet once it’s approved.
        </p>
      </header>
      <TasksView tasks={memberTasks} />
    </div>
  );
}
