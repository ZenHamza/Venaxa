import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";

import { getLegalPage } from "@/lib/blog";

const PROSE =
  "[&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground " +
  "[&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-foreground " +
  "[&_p]:mt-4 [&_p]:text-base [&_p]:leading-7 [&_p]:text-muted-foreground " +
  "[&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-6 " +
  "[&_li]:mt-2 [&_li]:text-base [&_li]:leading-7 [&_li]:text-muted-foreground " +
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 " +
  "[&_strong]:font-semibold [&_strong]:text-foreground " +
  "[&_blockquote]:mt-6 [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-foreground " +
  "[&_hr]:my-10 [&_hr]:border-border";

export async function LegalArticle({ slug }: { slug: string }) {
  const page = getLegalPage(slug);
  if (!page) notFound();

  const { content } = await compileMDX({ source: page.content });

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:py-24">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary">Legal</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-3xl">{page.title}</h1>
        {page.description ? <p className="mt-3 text-base leading-relaxed text-muted-foreground">{page.description}</p> : null}
        {page.date ? (
          <p className="mt-4 text-xs text-muted-foreground">
            Last updated <time dateTime={page.date}>{page.date}</time>
          </p>
        ) : null}
      </header>

      <div className={`mt-8 ${PROSE}`}>{content}</div>
    </div>
  );
}
