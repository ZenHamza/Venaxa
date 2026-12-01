// FIX: skeleton while the customer list loads.
import { LoadingRegion, PageHeaderSkeleton, TableSkeleton } from "@/components/skeletons";

export default function CustomersLoading() {
  return (
    <LoadingRegion label="Loading customers">
      <PageHeaderSkeleton />
      <TableSkeleton rows={10} columns={8} toolbar />
    </LoadingRegion>
  );
}
