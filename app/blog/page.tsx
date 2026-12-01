import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";

import { getAllPosts } from "@/lib/blog";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blog",
  description: "Practical guides on freelancing, micro-tasks, digital marketing and learning skills that pay.",
  alternates: { canonical: `${SITE.url}/blog` },
};

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function BlogPage() {
  const posts = getAllPosts();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">The Venaxa blog</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">Learn something that pays.</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          No hype. Straight guides on freelancing, micro-tasks, marketing and the skills worth learning first.
        </p>
      </header>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <article
            key={post.slug}
            className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card/40 transition-colors hover:border-primary/40"
          >
            <Link href={`/blog/${post.slug}`} className="block aspect-[16/9] overflow-hidden border-b border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.coverImage}
                alt=""
                className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                loading="lazy"
              />
            </Link>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-2">
                  <CalendarDays aria-hidden className="size-3.5" />
                  <time dateTime={post.date}>{post.date ? dateFormatter.format(new Date(`${post.date}T00:00:00Z`)) : ""}</time>
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock aria-hidden className="size-3.5" />
                  {post.readingTime} min
                </span>
              </div>
              <h2 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-foreground">
                <Link href={`/blog/${post.slug}`} className=" hover:text-primary hover:underline">
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{post.description}</p>
              {post.tags.length > 0 ? (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {post.tags.slice(0, 2).map((tag) => (
                    <li key={tag} className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                      {tag}
                    </li>
                  ))}
                </ul>
              ) : null}
              {/* AUDIT-FIX: Med #2 — extend the CTA hit area to 44px on touch. */}
              <Link
                href={`/blog/${post.slug}`}
                className="tap-target mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Read article
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
