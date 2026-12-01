import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * FIX: inline, persistent form-level error. Server failures used to appear only as a toast that
 * vanished after a few seconds; this stays next to the submit button until the next attempt.
 */
export function FormAlert({ message, className }: { message?: string | null; className?: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-danger",
        className,
      )}
    >
      <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>{message}</p>
    </div>
  );
}
