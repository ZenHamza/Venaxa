import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");
const LEGAL_DIR = path.join(process.cwd(), "content", "legal");

export type PostMeta = {
  slug: string;
  title: string;
  /** Search-optimised title (<=60 chars). Falls back to `title`. */
  seoTitle: string;
  description: string;
  /** Search-optimised description (150-160 chars). Falls back to `description`. */
  metaDescription: string;
  targetKeyword: string;
  keywords: string[];
  date: string;
  coverImage: string;
  coverAlt: string;
  tags: string[];
  author: string;
  relatedSlugs: string[];
  /** Minutes at 200 words per minute, unless the frontmatter sets it. */
  readingTime: number;
};

export type Post = PostMeta & { content: string };

function mdxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".mdx"))
    .sort();
}

function parse(dir: string, slug: string): Post | null {
  const file = path.join(dir, `${slug}.mdx`);
  if (!fs.existsSync(file)) return null;

  const raw = fs.readFileSync(file, "utf8");
  const { data, content } = matter(raw);
  const tags = Array.isArray(data.tags) ? data.tags.map(String) : [];
  const keywords = Array.isArray(data.keywords) ? data.keywords.map(String) : [];
  const relatedSlugs = Array.isArray(data.relatedSlugs) ? data.relatedSlugs.map(String) : [];
  const title = String(data.title ?? slug);
  // Older posts use `description`; the SEO schema uses `metaDescription`. Either works.
  const description = String(data.description ?? data.metaDescription ?? "");

  // Reading time is measured from the body so it stays honest as posts are edited.
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const measured = Math.max(1, Math.round(words / 200));

  return {
    slug,
    title,
    seoTitle: String(data.seoTitle ?? title),
    description,
    metaDescription: String(data.metaDescription ?? description),
    targetKeyword: String(data.targetKeyword ?? ""),
    keywords,
    date: String(data.date ?? ""),
    coverImage: String(data.coverImage ?? ""),
    coverAlt: String(data.coverAlt ?? ""),
    tags,
    author: String(data.author ?? "Venaxa Team"),
    relatedSlugs,
    readingTime: Number.isFinite(Number(data.readingTime)) && Number(data.readingTime) > 0 ? Number(data.readingTime) : measured,
    content,
  };
}

export function getPostSlugs(): string[] {
  return mdxFiles(BLOG_DIR).map((file) => file.replace(/\.mdx$/, ""));
}

export function getPost(slug: string): Post | null {
  return parse(BLOG_DIR, slug);
}

export function getAllPosts(): PostMeta[] {
  return getPostSlugs()
    .map((slug) => parse(BLOG_DIR, slug))
    .filter((post): post is Post => post !== null)
    .map(({ content: _content, ...meta }) => meta)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getLegalSlugs(): string[] {
  return mdxFiles(LEGAL_DIR).map((file) => file.replace(/\.mdx$/, ""));
}

export function getLegalPage(slug: string): Post | null {
  return parse(LEGAL_DIR, slug);
}
