"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { compileMDX } from "next-mdx-remote/rsc";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.isAdmin) throw new Error("Not authorised");
  return session.user;
}

const courseSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,60}$/, "Use lowercase letters, numbers and dashes (3–60 characters)."),
  title: z.string().trim().min(3, "Give the course a title.").max(120),
  description: z.string().trim().min(20, "Write at least a sentence.").max(400),
  thumbnail: z.string().trim().max(300).optional().default(""),
  tags: z.array(z.string().trim().min(1).max(30)).max(8, "Keep it to 8 tags.").optional().default([]),
  order: z.coerce.number().int().min(0).max(999),
  isPublished: z.boolean().optional().default(false),
  downloadUrl: z.string().trim().url("Use a full URL.").max(500).or(z.literal("")).optional().default(""),
  mdxContent: z.string().trim().min(50, "The lesson text is too short.").max(200_000),
});

function refresh(slug?: string) {
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath("/dashboard/courses");
  revalidatePath("/sitemap.xml");
  if (slug) {
    revalidatePath(`/courses/${slug}`);
    revalidatePath(`/dashboard/courses/${slug}`);
  }
}

/** Compiles the MDX so a broken lesson can't be saved and crash the course page later. */
async function validMdx(source: string): Promise<string | null> {
  try {
    // The preview marker is an HTML comment (invalid MDX); it is stripped at render time too.
    await compileMDX({ source: source.replace(/<!--\s*preview-end\s*-->/g, "") });
    return null;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid MDX.";
    return message.split("\n")[0].slice(0, 180);
  }
}

export async function createCourse(input: z.input<typeof courseSchema>): Promise<Result> {
  await requireAdmin();
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const exists = await prisma.course.findUnique({ where: { slug: parsed.data.slug }, select: { id: true } });
  if (exists) return { ok: false, error: "That slug is already used by another course." };

  const mdxError = await validMdx(parsed.data.mdxContent);
  if (mdxError) return { ok: false, error: `Lesson text doesn't compile: ${mdxError}` };

  const course = await prisma.course.create({
    data: {
      slug: parsed.data.slug,
      title: parsed.data.title,
      description: parsed.data.description,
      thumbnail: parsed.data.thumbnail || "/courses/default.svg",
      tags: parsed.data.tags,
      order: parsed.data.order,
      isPublished: parsed.data.isPublished,
      downloadUrl: parsed.data.downloadUrl || null,
      mdxContent: parsed.data.mdxContent,
    },
    select: { id: true },
  });

  refresh(parsed.data.slug);
  return { ok: true, id: course.id };
}

export async function updateCourse(input: z.input<typeof courseSchema> & { id: string }): Promise<Result> {
  await requireAdmin();
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  if (!input.id) return { ok: false, error: "Unknown course." };

  const existing = await prisma.course.findUnique({
    where: { id: input.id },
    select: { id: true, slug: true },
  });
  if (!existing) return { ok: false, error: "That course no longer exists." };

  if (existing.slug !== parsed.data.slug) {
    const taken = await prisma.course.findUnique({ where: { slug: parsed.data.slug }, select: { id: true } });
    if (taken) return { ok: false, error: "That slug is already used by another course." };
  }

  const mdxError = await validMdx(parsed.data.mdxContent);
  if (mdxError) return { ok: false, error: `Lesson text doesn't compile: ${mdxError}` };

  await prisma.course.update({
    where: { id: existing.id },
    data: {
      slug: parsed.data.slug,
      title: parsed.data.title,
      description: parsed.data.description,
      thumbnail: parsed.data.thumbnail || "/courses/default.svg",
      tags: parsed.data.tags,
      order: parsed.data.order,
      isPublished: parsed.data.isPublished,
      downloadUrl: parsed.data.downloadUrl || null,
      mdxContent: parsed.data.mdxContent,
    },
  });

  refresh(existing.slug);
  refresh(parsed.data.slug);
  return { ok: true };
}

export async function setCoursePublished(id: string, isPublished: boolean): Promise<Result> {
  await requireAdmin();
  if (!id) return { ok: false, error: "Unknown course." };

  const course = await prisma.course.update({
    where: { id },
    data: { isPublished },
    select: { slug: true },
  });
  refresh(course.slug);
  return { ok: true };
}

export async function deleteCourse(id: string): Promise<Result> {
  await requireAdmin();
  if (!id) return { ok: false, error: "Unknown course." };

  const course = await prisma.course.findUnique({ where: { id }, select: { slug: true } });
  if (!course) return { ok: false, error: "That course no longer exists." };

  await prisma.course.delete({ where: { id } });
  refresh(course.slug);
  return { ok: true };
}
