// AUDIT-FIX: Med #1 — no route-level loading state for the dynamic admins page.
import { LoadingRegion, PageHeaderSkeleton, TableSkeleton } from "@/components/skeletons";

export default function AdminsLoading() {
  return (
    <LoadingRegion label="Loading admins">
      <PageHeaderSkeleton />
      <TableSkeleton rows={4} columns={4} />
    </LoadingRegion>
  );
}
