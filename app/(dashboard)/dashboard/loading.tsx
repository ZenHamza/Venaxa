// FIX: skeleton while the dashboard's server data loads (was a blank main area).
import { ChartSkeleton, LoadingRegion, PageHeaderSkeleton, StatCardsSkeleton, TableSkeleton } from "@/components/skeletons";

export default function DashboardLoading() {
  return (
    <LoadingRegion label="Loading your dashboard">
      <PageHeaderSkeleton />
      <StatCardsSkeleton count={4} />
      <ChartSkeleton />
      <TableSkeleton rows={5} columns={4} />
    </LoadingRegion>
  );
}
