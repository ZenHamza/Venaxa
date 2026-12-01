// FIX: skeleton while admin metrics load.
import { ChartSkeleton, LoadingRegion, PageHeaderSkeleton, StatCardsSkeleton, TableSkeleton } from "@/components/skeletons";

export default function AdminLoading() {
  return (
    <LoadingRegion label="Loading admin overview">
      <PageHeaderSkeleton />
      <StatCardsSkeleton count={5} />
      <ChartSkeleton />
      <TableSkeleton rows={6} columns={3} />
    </LoadingRegion>
  );
}
