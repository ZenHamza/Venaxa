import { cn } from "@/lib/utils";

// FIX: shared skeleton block for loading states (replaces blank screens while server data loads).
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("animate-pulse rounded-md bg-white/[0.06] motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

export { Skeleton };
