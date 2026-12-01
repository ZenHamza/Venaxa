import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { compileMDX } from "next-mdx-remote/rsc";

import { getPost, getPostSlugs } from "@/lib/blog";
import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  return {
    title: post.seoTitle,
    description: post.metaDescription,
    keywords: post.keywords.length > 0 ? post.keywords : undefined,
    authors: [{ name: post.author }],
    alternates: { canonical: `${SITE.url}/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.seoTitle,
      description: post.metaDescription,
      url: `${SITE.url}/blog/${post.slug}`,
      images: [{ url: `${SITE.url}${post.coverImage}`, width: 1200, height: 630, alt: post.coverAlt || post.title }],
      publishedTime: post.date,
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.seoTitle,
      description: post.metaDescription,
      images: [`${SITE.url}${post.coverImage}`],
    },
  };
}

const PROSE =
  "[&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground " +
  "[&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-foreground " +
  "[&_p]:mt-4 [&_p]:text-base [&_p]:leading-7 [&_p]:text-muted-foreground " +
  "[&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 " +
  "[&_li]:mt-2 [&_li]:text-base [&_li]:leading-7 [&_li]:text-muted-foreground " +
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 " +
  "[&_strong]:font-semibold [&_strong]:text-foreground " +
  "[&_blockquote]:mt-6 [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-foreground " +
  "[&_hr]:my-10 [&_hr]:border-border [&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm";

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const { content } = await compileMDX({ source: post.content });

  // Manual internal links written with the article, so they stay editorially relevant.
  const relatedPosts = post.relatedSlugs
    .map((slug) => getPost(slug))
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null && entry.slug !== post.slug)
    .slice(0, 3);

  let relatedCourses: { slug: string; title: string; description: string }[] = [];

  try {
    if (post.tags.length > 0) {
      relatedCourses = await prisma.course.findMany({
        where: { isPublished: true, tags: { hasSome: post.tags } },
        orderBy: { order: "asc" },
        take: 3,
        select: { slug: true, title: true, description: true },
      });
    }
  } catch {
    relatedCourses = [];
  }

  const wordCount = post.content.trim().split(/\s+/).filter(Boolean).length;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.seoTitle,
    description: post.metaDescription,
    datePublished: post.date,
    dateModified: post.date,
    image: `${SITE.url}${post.coverImage}`,
    mainEntityOfPage: `${SITE.url}/blog/${post.slug}`,
    keywords: post.keywords.join(", "),
    articleSection: post.tags[0] ?? "Guides",
    wordCount,
    inLanguage: "en",
    author: { "@type": "Organization", name: post.author, url: SITE.url },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      url: SITE.url,
      logo: { "@type": "ImageObject", url: `${SITE.url}/icon.svg` },
    },
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
      {/* AUDIT-FIX: Med #2 — extend the back link hit area to 44px on touch. */}
      <Link
        href="/blog"
        className="tap-target inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        All articles
      </Link>

      <article className="mt-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium uppercase tracking-[0.16em] text-primary">
          <time dateTime={post.date}>{post.date}</time>
          <span aria-hidden className="text-border">·</span>
          <span className="text-muted-foreground">{post.readingTime} min read</span>
          <span aria-hidden className="text-border">·</span>
          <span className="text-muted-foreground">{post.author}</span>
        </div>
        <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">{post.title}</h1>
        <p className="mt-4 text-xl leading-relaxed text-muted-foreground">{post.description}</p>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={post.coverImage}
          alt={post.coverAlt || post.title}
          className="mt-8 aspect-[16/9] w-full rounded-xl border border-border object-cover"
        />

        <div className={`mt-10 ${PROSE}`}>{content}</div>
      </article>

      {relatedPosts.length > 0 ? (
        <section aria-labelledby="related-posts" className="mt-14 border-t border-border pt-10">
          <h2 id="related-posts" className="text-xl font-semibold tracking-tight text-foreground">
            Keep reading
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {relatedPosts.map((entry) => (
              <li key={entry.slug}>
                <Link
                  href={`/blog/${entry.slug}`}
                  className="flex h-full flex-col gap-2 rounded-xl border border-border bg-card/40 p-4 transition-colors hover:border-primary/40"
                >
                  <span className="text-xs text-muted-foreground">{entry.readingTime} min read</span>
                  <span className="text-sm font-semibold leading-snug text-foreground">{entry.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {relatedCourses.length > 0 ? (
        <section aria-labelledby="related-courses" className="mt-14 border-t border-border pt-10">
          <h2 id="related-courses" className="text-xl font-semibold tracking-tight text-foreground">
            Related courses
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {relatedCourses.map((course) => (
              <li key={course.slug}>
                <Link
                  href={`/courses/${course.slug}`}
                  className="group flex h-full flex-col rounded-xl border border-border bg-card/40 p-4 transition-colors hover:border-primary/40"
                >
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <BookOpen aria-hidden className="size-3.5" />
                    Course
                  </span>
                  <span className="mt-2 text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
                    {course.title}
                  </span>
                  <span className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">{course.description}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                    Preview
                    <ArrowRight aria-hidden className="size-3.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
