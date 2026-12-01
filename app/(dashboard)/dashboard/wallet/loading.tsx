// FIX: skeleton while wallet balance and transactions load.
import { LoadingRegion, PageHeaderSkeleton, TableSkeleton } from "@/components/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function WalletLoading() {
  return (
    <LoadingRegion label="Loading your wallet">
      <PageHeaderSkeleton />
      <div className="rounded-xl border border-border bg-card/40 p-6 sm:p-8">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-4 h-14 w-56" />
        <div className="mt-8 grid grid-cols-2 gap-3 sm:flex">
          <Skeleton className="h-12 w-full sm:w-36" />
          <Skeleton className="h-12 w-full sm:w-36" />
        </div>
      </div>
      <TableSkeleton rows={8} columns={5} />
    </LoadingRegion>
  );
}
