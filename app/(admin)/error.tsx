"use client";

// AUDIT-FIX: same as the dashboard boundary, scoped to the admin shell so a failed admin
// page doesn't replace the navigation and session context.
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card/60 p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full border border-border bg-background text-danger">
          <AlertTriangle aria-hidden className="size-5" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">Admin page didn&rsquo;t load</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          No database write completed. Retry, or return to the admin overview.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-xs text-muted-foreground">Reference {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button onClick={reset} className="h-11">
            <RotateCcw aria-hidden />
            Try again
          </Button>
          <Button asChild variant="outline" className="h-11">
            <Link href="/admin">
              <Home aria-hidden />
              Overview
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
