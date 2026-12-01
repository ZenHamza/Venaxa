import Link from "next/link";

import { cn } from "@/lib/utils";

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      aria-label="Venaxa home"
      className={cn(
        "inline-flex min-h-11 items-center gap-3 rounded-md", // FIX: 44px tall hit area
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-lg bg-primary text-base font-black leading-none text-primary-foreground"
      >
        V
      </span>
      <span className="text-base font-semibold tracking-[0.22em] text-foreground">VENAXA</span>
    </Link>
  );
}
