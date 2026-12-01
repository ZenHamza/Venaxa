"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";

import { cn } from "@/lib/utils";

/** Magic UI-style card: a lime gradient follows the cursor across the border and surface. */
export function MagicCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const x = useMotionValue(-300);
  const y = useMotionValue(-300);
  const border = useMotionTemplate`radial-gradient(220px circle at ${x}px ${y}px, rgba(198,244,50,0.6), #2A2A2E 65%)`;
  const glow = useMotionTemplate`radial-gradient(320px circle at ${x}px ${y}px, rgba(198,244,50,0.08), transparent 70%)`;

  return (
    <div
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set(e.clientX - r.left);
        y.set(e.clientY - r.top);
      }}
      onPointerLeave={() => {
        x.set(-300);
        y.set(-300);
      }}
      className={cn("group relative h-full rounded-xl p-px transition-transform duration-200 hover:-translate-y-0.5", className)}
    >
      <motion.div aria-hidden className="absolute inset-0 rounded-xl bg-border" style={{ background: border }} />
      <div className="relative h-full overflow-hidden rounded-[15px] bg-[linear-gradient(180deg,#151517_0%,#0F0F11_100%)]">
        <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: glow }} />
        <div className="relative h-full">{children}</div>
      </div>
    </div>
  );
}
