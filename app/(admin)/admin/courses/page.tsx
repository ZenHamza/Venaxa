import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { CoursesManager, type AdminCourse } from "@/components/admin/courses/CoursesManager";

export const metadata: Metadata = { title: "Courses" };

export default async function AdminCoursesPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/login?callbackUrl=/admin/courses");

  const courses = await prisma.course.findMany({ orderBy: [{ order: "asc" }, { title: "asc" }] });

  const rows: AdminCourse[] = courses.map((course) => ({
    id: course.id,
    slug: course.slug,
    title: course.title,
    description: course.description,
    thumbnail: course.thumbnail,
    tags: course.tags,
    order: course.order,
    isPublished: course.isPublished,
    downloadUrl: course.downloadUrl,
    mdxContent: course.mdxContent,
  }));

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Courses</h1>
        <p className="text-sm text-muted-foreground">
          Add lessons, attach the member download, and publish when the page is ready.
        </p>
      </header>
      <CoursesManager initial={rows} />
    </div>
  );
}
