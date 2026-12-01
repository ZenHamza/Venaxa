"use client";

// AUDIT-FIX: no error.tsx existed anywhere, so any uncaught server error fell through to
// Next.js's generic 500 screen with no way back into the app.
import { ErrorScreen } from "@/components/system/ErrorScreen";

export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorScreen
      code="500"
      title="Something went wrong"
      description="That page didn't load. Nothing was charged or changed. Try again, or head back home."
      reset={reset}
      reference={error.digest}
    />
  );
}
