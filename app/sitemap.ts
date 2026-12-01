import type { MetadataRoute } from "next";

import { getAllPosts, getLegalSlugs } from "@/lib/blog";
import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPaths = [
    { path: "", priority: 1, changeFrequency: "weekly" as const },
    { path: "/register", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/courses", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/blog", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/about", priority: 0.5, changeFrequency: "monthly" as const },
    { path: "/contact", priority: 0.4, changeFrequency: "yearly" as const },
  ];

  let courseEntries: MetadataRoute.Sitemap = [];

  try {
    const courses = await prisma.course.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      select: { slug: true, createdAt: true },
    });

    courseEntries = courses.map((course) => ({
      url: `${SITE.url}/courses/${course.slug}`,
      lastModified: course.createdAt,
      changeFrequency: "monthly",
      priority: 0.7,
    }));
  } catch {
    courseEntries = [];
  }

  const posts = getAllPosts().map((post) => ({
    url: `${SITE.url}/blog/${post.slug}`,
    lastModified: post.date ? new Date(`${post.date}T00:00:00Z`) : now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const legal = getLegalSlugs()
    .filter((slug) => !["about", "contact"].includes(slug))
    .map((slug) => ({
      url: `${SITE.url}/${slug}`,
      lastModified: now,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    }));

  return [
    ...staticPaths.map((page) => ({
      url: `${SITE.url}${page.path}`,
      lastModified: now,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...courseEntries,
    ...posts,
    ...legal,
  ];
}
