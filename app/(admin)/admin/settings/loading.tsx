// FIX: skeleton while platform settings load.
import { FormSectionSkeleton, LoadingRegion, PageHeaderSkeleton } from "@/components/skeletons";

export default function SettingsLoading() {
  return (
    <LoadingRegion label="Loading settings">
      <PageHeaderSkeleton />
      <FormSectionSkeleton fields={6} />
      <FormSectionSkeleton fields={2} />
      <FormSectionSkeleton fields={1} />
    </LoadingRegion>
  );
}
