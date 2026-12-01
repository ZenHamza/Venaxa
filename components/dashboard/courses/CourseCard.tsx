import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Download, Layers } from "lucide-react";

import { Button } from "@/components/ui/button";

/** A published course as the member library shows it. Reading time and sections come from the lesson text. */
export type LibraryCourse = {
  slug: string;
  title: string;
  description: string;
  thumbnail: string;
  tags: string[];
  minutes: number;
  sections: number;
  /** Member-only course files; when set, the card shows a download action. */
  downloadUrl?: string | null;
};

export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h}h` : `${h}h ${m}m`;
};

export function CourseCard({ course }: { course: LibraryCourse }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-[linear-gradient(180deg,#18181A_0%,#121214_100%)] transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/30">
      {/* Covers carry baked-in titles, so they keep their own 16:9 frame instead of being cropped beside the text. */}
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden border-b border-border bg-[#111113]">
        {course.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnail}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div aria-hidden className="absolute inset-0 grid place-items-center bg-[radial-gradient(120%_90%_at_20%_10%,rgba(198,244,50,0.2),transparent_55%)]">
            <span className="grid size-16 place-items-center rounded-xl border border-primary/30 bg-background/60 text-primary">
              <BookOpen className="size-7" strokeWidth={1.75} />
            </span>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-5">
        {course.tags.length > 0 && (
          <p className="truncate text-xs font-medium text-muted-foreground">{course.tags.slice(0, 2).join(" · ")}</p>
        )}
        <h3 className="text-base font-semibold leading-snug text-foreground">{course.title}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{course.description}</p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <Clock aria-hidden className="size-3.5" />
            {formatDuration(course.minutes)} read
          </span>
          {course.sections > 0 && (
            <span className="inline-flex items-center gap-2">
              <Layers aria-hidden className="size-3.5" />
              {course.sections} {course.sections === 1 ? "section" : "sections"}
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Button asChild size="sm" className="flex-1 sm:flex-none">
            <Link href={`/dashboard/courses/${course.slug}`} aria-label={`Open ${course.title}`}>
              Open course
              <ArrowRight />
            </Link>
          </Button>
          {course.downloadUrl ? (
            <Button asChild size="sm" variant="outline" className="border-primary/30 text-primary">
              <a
                href={course.downloadUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Download files for ${course.title}`}
              >
                <Download />
                Files
              </a>
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
