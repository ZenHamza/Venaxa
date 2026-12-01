"use client";

import { ErrorScreen } from "@/components/system/ErrorScreen";
import "./globals.css";

/**
 * Last-resort boundary: catches errors thrown by the root layout itself, so it has to
 * render its own <html> and <body>.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ErrorScreen
          code="500"
          title="Something broke on our side"
          description="The page couldn't be rendered. Nothing was charged or changed — try again, or head back home."
          reset={reset}
          reference={error.digest}
        />
      </body>
    </html>
  );
}
