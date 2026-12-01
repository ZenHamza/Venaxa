import type { Metadata } from "next";

import { ErrorScreen } from "@/components/system/ErrorScreen";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      title="This page doesn't exist"
      description="The link may be old, mistyped, or the page may have moved. Your account and balance are untouched."
    />
  );
}
