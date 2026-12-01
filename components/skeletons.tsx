import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/*
 * FIX: route-level loading skeletons. Each mirrors the layout of the page it stands in for,
 * so content swaps in without the page jumping. Announced once to screen readers.
 */

export function LoadingRegion({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-6 lg:gap-8">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function PageHeaderSkeleton({ withSubtitle = true }: { withSubtitle?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-8 w-56" />
      {withSubtitle && <Skeleton className="h-4 w-80 max-w-full" />}
    </div>
  );
}

export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2",
        count === 5 ? "lg:grid-cols-3 2xl:grid-cols-5" : "xl:grid-cols-4",
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col gap-4 rounded-xl border border-border bg-card/40 p-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="size-9 rounded-lg" />
          </div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card/40 p-5 sm:p-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <Skeleton className="h-8 w-28" />
      </div>
      <Skeleton className="h-72 w-full rounded-lg sm:h-80" />
    </div>
  );
}

export function TableSkeleton({ rows = 6, columns = 5, toolbar = false }: { rows?: number; columns?: number; toolbar?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card/40">
      <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
        {toolbar ? <Skeleton className="h-10 w-full max-w-xs" /> : <Skeleton className="h-5 w-40" />}
        <Skeleton className="h-10 w-40" />
      </div>
      <div className="border-t border-border">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex items-center gap-6 border-b border-border px-5 py-4 last:border-b-0 sm:px-6">
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton key={c} className={cn("h-4", c === 1 ? "flex-[2]" : "flex-1")} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FormSectionSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="rounded-xl border border-border bg-card/40 p-5 sm:p-6">
      <Skeleton className="h-5 w-44" />
      <Skeleton className="mt-2 h-4 w-72 max-w-full" />
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
