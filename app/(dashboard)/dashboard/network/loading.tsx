// AUDIT-FIX: Med #1 — no route-level loading state for the dynamic network page.
import { LoadingRegion, PageHeaderSkeleton } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function NetworkLoading() {
  return (
    <LoadingRegion label="Loading your network">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeaderSkeleton />
        <div className="flex gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-5 w-10" />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-border bg-card/40 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </div>
        <Skeleton className="mt-4 h-[min(72dvh,780px)] rounded-lg" />
      </div>
    </LoadingRegion>
  );
}
