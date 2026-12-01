import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Practical courses in freelancing, marketing, design, development and online safety. Preview every course free, then unlock the full library with Premium membership.",
  alternates: { canonical: `${SITE.url}/courses` },
  openGraph: {
    title: "Courses | Venaxa",
    description:
      "Practical courses in freelancing, marketing, design, development and online safety. Preview every course free.",
    url: `${SITE.url}/courses`,
  },
};

export default async function CoursesPage() {
  const courses = await prisma.course.findMany({
    where: { isPublished: true },
    orderBy: { order: "asc" },
    select: { slug: true, title: true, description: true, thumbnail: true, tags: true, downloadUrl: true },
  });

  // Same rule as the member library: courses with files first.
  courses.sort((a, b) => Number(!a.downloadUrl) - Number(!b.downloadUrl));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Course library</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">Skills you can use on Monday.</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          Every course opens with a free preview. Premium membership unlocks the full library, the task marketplace and the affiliate
          dashboard.
        </p>
      </header>

      {courses.length === 0 ? (
        <p className="mt-12 rounded-xl border border-border bg-card/40 px-5 py-8 text-sm text-muted-foreground">
          Courses are being prepared. Check back shortly.
        </p>
      ) : (
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <article
              key={course.slug}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card/40 transition-colors hover:border-primary/40"
            >
              <Link href={`/courses/${course.slug}`} className="block aspect-[16/9] overflow-hidden border-b border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={course.thumbnail}
                  alt=""
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <BookOpen aria-hidden className="size-3.5" />
                  <span>Course</span>
                </div>
                <h2 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-foreground">
                  <Link href={`/courses/${course.slug}`} className=" hover:text-primary hover:underline">
                    {course.title}
                  </Link>
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{course.description}</p>
                {/* AUDIT-FIX: Med #2 — extend the CTA hit area to 44px on touch. */}
                <Link
                  href={`/courses/${course.slug}`}
                  className="tap-target mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Preview course
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="mt-14 rounded-xl border border-primary/25 bg-[radial-gradient(90%_120%_at_0%_0%,rgba(198,244,50,0.12),transparent_60%),#111113] p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Unlock the full library</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          One membership opens every course, the paid task marketplace and the affiliate dashboard.
        </p>
        <Link
          href="/register"
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          Get Premium — {SITE.membership.pkr.toLocaleString("en-PK")} PKR
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </section>
    </div>
  );
}
