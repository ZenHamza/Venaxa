import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import { ArrowLeft, Clock, Download } from "lucide-react";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";
import { fullMdx } from "@/lib/course";
import { MembershipGate } from "@/components/dashboard/membership/MembershipGate";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await prisma.course.findUnique({ where: { slug }, select: { title: true } });
  return { title: course ? `${course.title} · Course` : "Course", robots: { index: false, follow: false } };
}

const PROSE =
  "[&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-foreground " +
  "[&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground " +
  "[&_h3]:mt-8 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground " +
  "[&_p]:mt-3 [&_p]:text-base [&_p]:leading-7 [&_p]:text-muted-foreground " +
  "[&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 " +
  "[&_li]:mt-2 [&_li]:text-base [&_li]:leading-7 [&_li]:text-muted-foreground " +
  "[&_strong]:font-semibold [&_strong]:text-foreground [&_blockquote]:mt-5 [&_blockquote]:border-l-2 " +
  "[&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_blockquote]:italic " +
  "[&_code]:rounded [&_code]:bg-white/5 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm [&_code]:text-foreground " +
  "[&_hr]:my-8 [&_hr]:border-border";

export default async function CoursePlayerPage({ params }: Props) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=/dashboard/courses/${slug}`);

  const [course, user] = await Promise.all([
    prisma.course.findUnique({ where: { slug } }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isActive: true, walletBalance: true },
    }),
  ]);

  if (!course || !course.isPublished) notFound();
  if (!user) redirect("/login");

  if (!user.isActive) {
    return (
      <div className="flex flex-col gap-6">
        <Link
          href="/dashboard/courses"
          className="tap-target inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Course library
        </Link>
        <MembershipGate
          title={`Unlock “${course.title}”`}
          description="Premium membership opens every lesson in this course, plus the task marketplace and affiliate dashboard."
          price={SITE.membership.pkr}
          balance={Number(user.walletBalance)}
        />
      </div>
    );
  }

  // The page already renders the title, so drop the lesson's own H1.
  const lesson = fullMdx(course.mdxContent).replace(/^#\s+.*\n+/, "");
  const { content } = await compileMDX({ source: lesson });
  const minutes = Math.max(1, Math.round(course.mdxContent.split(/\s+/).filter(Boolean).length / 200));

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/dashboard/courses"
        className="tap-target inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Course library
      </Link>

      <header className="flex flex-col gap-3 border-b border-border pb-6">
        {course.tags.length > 0 ? (
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary">{course.tags.join(" · ")}</p>
        ) : null}
        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-foreground">{course.title}</h1>
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">{course.description}</p>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock aria-hidden className="size-3.5" />
          {minutes} min read · included with your membership
        </p>
      </header>

      {course.downloadUrl ? (
        <section
          aria-labelledby="course-files"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/25 bg-[radial-gradient(120%_120%_at_0%_0%,rgba(198,244,50,0.14),transparent_60%),#111113] px-5 py-5 sm:px-6"
        >
          <div className="min-w-0">
            <h2 id="course-files" className="text-sm font-semibold text-foreground">
              Course files
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Full recordings and resources for this course, in Google Drive. Members only — please don&apos;t share the
              link.
            </p>
          </div>
          <Button asChild size="lg" className="shadow-glow">
            <a href={course.downloadUrl} target="_blank" rel="noreferrer">
              <Download aria-hidden />
              Download course files
            </a>
          </Button>
        </section>
      ) : null}

      <article className={`max-w-3xl ${PROSE}`}>{content}</article>
    </div>
  );
}
