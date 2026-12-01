import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Clock } from "lucide-react";
import { compileMDX } from "next-mdx-remote/rsc";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { previewMdx } from "@/lib/course";
import { SITE } from "@/lib/site";
import { formatAmount } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

// The CTA depends on the signed-in member (active, has balance, or signed out).
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await prisma.course.findUnique({ where: { slug } });

  if (!course || !course.isPublished) return {};

  return {
    title: course.title,
    description: course.description,
    alternates: { canonical: `${SITE.url}/courses/${course.slug}` },
    openGraph: {
      type: "article",
      title: course.title,
      description: course.description,
      url: `${SITE.url}/courses/${course.slug}`,
      images: [{ url: `${SITE.url}${course.thumbnail}`, width: 1200, height: 630, alt: course.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: course.title,
      description: course.description,
      images: [`${SITE.url}${course.thumbnail}`],
    },
  };
}

const PROSE =
  "[&_h1]:text-2xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-foreground " +
  "[&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground " +
  "[&_h3]:mt-6 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground " +
  "[&_p]:mt-3 [&_p]:text-base [&_p]:leading-7 [&_p]:text-muted-foreground " +
  "[&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 " +
  "[&_li]:mt-2 [&_li]:text-base [&_li]:leading-7 [&_li]:text-muted-foreground " +
  "[&_strong]:font-semibold [&_strong]:text-foreground";

export default async function CourseDetailPage({ params }: Props) {
  const { slug } = await params;
  const course = await prisma.course.findUnique({ where: { slug } });

  if (!course || !course.isPublished) notFound();

  const session = await auth();
  const viewer = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { isActive: true, walletBalance: true },
      })
    : null;

  const { content } = await compileMDX({ source: previewMdx(course.mdxContent) });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    url: `${SITE.url}/courses/${course.slug}`,
    image: `${SITE.url}${course.thumbnail}`,
    provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
    offers: {
      "@type": "Offer",
      category: "Paid",
      price: SITE.membership.pkr,
      priceCurrency: "PKR",
      availability: "https://schema.org/InStock",
      url: `${SITE.url}/register`,
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: "PT2H",
    },
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6 lg:py-24">
      {/* AUDIT-FIX: Med #2 — extend the back link hit area to 44px on touch. */}
      <Link
        href="/courses"
        className="tap-target inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        All courses
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <article>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary">Free preview</p>
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">{course.title}</h1>
          <p className="mt-4 text-xl leading-relaxed text-muted-foreground">{course.description}</p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={course.thumbnail}
            alt=""
            className="mt-8 aspect-[16/9] w-full rounded-xl border border-border object-cover"
          />

          <div className={`mt-8 ${PROSE}`}>{content}</div>

          <div className="mt-8 rounded-xl border border-border bg-card/40 p-5">
            <p className="text-sm font-semibold text-foreground">The rest of this course is for members.</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Premium membership unlocks every lesson, the task marketplace and the affiliate dashboard.
            </p>
          </div>
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-primary/25 bg-[radial-gradient(100%_80%_at_50%_0%,rgba(198,244,50,0.12),transparent_60%),#111113] p-6">
            <p className="text-sm font-semibold text-foreground">Premium membership</p>
            <p className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                {formatAmount(SITE.membership.pkr)}
              </span>
              <span className="text-sm font-medium text-muted-foreground">PKR</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              ₹{SITE.membership.inr} via UPI · US${SITE.membership.usd} via Binance Pay
            </p>

            <ul className="mt-5 flex flex-col gap-2.5 border-t border-border pt-5 text-sm text-foreground/90">
              {["Full course library", "Paid task marketplace", "Affiliate dashboard", "Wallet withdrawals"].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Check aria-hidden className="size-4 text-primary" />
                  {item}
                </li>
              ))}
            </ul>

            {viewer?.isActive ? (
              <>
                <Link
                  href={`/dashboard/courses/${course.slug}`}
                  className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
                >
                  Continue learning
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <Check aria-hidden className="size-3.5 text-primary" />
                  {course.downloadUrl ? "Included with your membership · course files ready" : "Included with your membership"}
                </p>
              </>
            ) : viewer ? (
              <>
                <Link
                  href={`/dashboard/courses/${course.slug}`}
                  className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
                >
                  Unlock Full Course — {formatAmount(SITE.membership.pkr)} PKR
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <Clock aria-hidden className="size-3.5" />
                  {Number(viewer.walletBalance) >= SITE.membership.pkr
                    ? `Pay from your wallet (PKR ${formatAmount(Number(viewer.walletBalance))} available)`
                    : `Wallet: PKR ${formatAmount(Number(viewer.walletBalance))} — top up to unlock`}
                </p>
              </>
            ) : (
              <>
                <Link
                  href={`/register?next=/dashboard/courses/${course.slug}`}
                  className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
                >
                  Create an account to unlock
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <Clock aria-hidden className="size-3.5" />
                  One-time payment, lifetime access
                </p>
              </>
            )}
          </div>
        </aside>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
