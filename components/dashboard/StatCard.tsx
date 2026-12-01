"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";

import { cn } from "@/lib/utils";

/**
 * Aceternity-style stat card: a cursor-following lime spotlight, a gradient hairline
 * border that lights up on hover, and a soft glow under the icon.
 */
export function StatCard({
  label,
  icon,
  children,
  footer,
  highlight = false,
  className,
}: {
  label: string;
  /** A rendered icon element, e.g. `<Users />` (components can't cross the server/client boundary). */
  icon: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Gives the card a permanent lime wash — used for the most important metric. */
  highlight?: boolean;
  className?: string;
}) {
  const mouseX = useMotionValue(-400);
  const mouseY = useMotionValue(-400);

  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${mouseX}px ${mouseY}px, rgba(198, 244, 50, 0.10), transparent 70%)`;
  const borderGlow = useMotionTemplate`radial-gradient(180px circle at ${mouseX}px ${mouseY}px, rgba(198, 244, 50, 0.55), transparent 70%)`;

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  }

  return (
    <div
      onPointerMove={onPointerMove}
      className={cn(
        "group relative rounded-xl p-px",
        "bg-[linear-gradient(180deg,#2A2A2E_0%,rgba(42,42,46,0.4)_100%)]",
        className,
      )}
    >
      {/* Border glow that follows the cursor */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: borderGlow }}
      />

      <div
        className={cn(
          "relative flex h-full flex-col gap-4 overflow-hidden rounded-[15px] p-5",
          highlight
            ? "bg-[radial-gradient(120%_100%_at_100%_0%,rgba(198,244,50,0.14)_0%,#141416_55%)]"
            : "bg-[linear-gradient(180deg,#1A1A1C_0%,#141416_100%)]",
        )}
      >
        {/* Spotlight fill */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: spotlight }}
        />
        {/* Top-edge highlight */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
        />

        <div className="relative flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
          <span className="relative grid size-9 place-items-center rounded-lg border border-border bg-background/60 text-primary">
            <span
              aria-hidden
              className="absolute inset-0 rounded-lg bg-primary/20 opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-100"
            />
            <span aria-hidden className="relative [&_svg]:size-4">
              {icon}
            </span>
          </span>
        </div>

        <div className="relative text-3xl font-semibold tracking-tight tabular-nums text-foreground">{children}</div>

        {footer ? <div className="relative mt-auto text-xs text-muted-foreground">{footer}</div> : null}
      </div>
    </div>
  );
}
