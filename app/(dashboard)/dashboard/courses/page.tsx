import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { CourseCard, formatDuration, type LibraryCourse } from "@/components/dashboard/courses/CourseCard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Courses" };

const WORDS_PER_MINUTE = 200;

export default async function CoursesPage() {
  // Real published courses (was mock data). There is no progress tracking in the schema yet,
  // so the library shows reading time and sections rather than invented completion rates.
  const rows = await prisma.course.findMany({
    where: { isPublished: true },
    orderBy: { order: "asc" },
    select: {
      slug: true,
      title: true,
      description: true,
      thumbnail: true,
      tags: true,
      mdxContent: true,
      downloadUrl: true,
    },
  });

  const courses: LibraryCourse[] = rows
    .map(({ mdxContent, ...course }) => ({
      ...course,
      minutes: Math.max(1, Math.round(mdxContent.split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE)),
      sections: (mdxContent.match(/^##\s/gm) ?? []).length,
    }))
    // Courses that ship downloadable files lead the library; the rest keep the editor's order.
    .sort((a, b) => Number(!a.downloadUrl) - Number(!b.downloadUrl));
  const totalMinutes = courses.reduce((sum, c) => sum + c.minutes, 0);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Course Library</h1>
          <p className="text-sm text-muted-foreground">Every course is included with your Premium membership.</p>
        </div>
        {courses.length > 0 && (
          <dl className="flex gap-6 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Courses</dt>
              <dd className="mt-1 font-semibold tabular-nums text-primary">{courses.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Total reading</dt>
              <dd className="mt-1 font-semibold tabular-nums text-foreground">{formatDuration(totalMinutes)}</dd>
            </div>
          </dl>
        )}
      </header>

      {courses.length === 0 ? (
        <EmptyState
          className="rounded-xl border border-dashed border-border"
          icon={<BookOpen />}
          title="No courses published yet"
          description="New courses are on the way. Check back soon."
          action={
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/tasks">Earn with tasks meanwhile</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <li key={course.slug} className="flex [&>article]:w-full">
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
