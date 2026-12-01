import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Magic UI-style marquee: the children are repeated and slid in a seamless loop.
 * Pauses on hover/focus, and stands still for people who prefer reduced motion.
 */
export function Marquee({
  children,
  reverse = false,
  repeat = 4,
  duration = "40s",
  gap = "1rem",
  className,
}: {
  children: React.ReactNode;
  reverse?: boolean;
  repeat?: number;
  duration?: string;
  gap?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]",
        className,
      )}
      style={{ "--marquee-duration": duration, "--marquee-gap": gap, gap } as React.CSSProperties}
    >
      {Array.from({ length: repeat }).map((_, i) => (
        <div
          key={i}
          aria-hidden={i > 0 || undefined}
          className={cn(
            "flex shrink-0 animate-marquee justify-around group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none",
            reverse && "[animation-direction:reverse]",
          )}
          style={{ gap }}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
