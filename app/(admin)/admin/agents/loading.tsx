// AUDIT-FIX: Med #1 — no route-level loading state for the dynamic agents page.
import { LoadingRegion, PageHeaderSkeleton, TableSkeleton } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function AgentsLoading() {
  return (
    <LoadingRegion label="Loading agents">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeaderSkeleton />
        <div className="flex gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-14" />
            </div>
          ))}
        </div>
      </div>
      <TableSkeleton rows={6} columns={6} />
    </LoadingRegion>
  );
}
