import * as React from "react";

import { Label } from "@/components/ui/label";

/** Label + control + hint/error, with ids wired for aria-describedby. */
export function FormField({
  id,
  label,
  hint,
  error,
  children,
  labelAside,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  error?: string | null;
  labelAside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {labelAside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const describedBy = (id: string, error?: string | null, hint?: unknown) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;
