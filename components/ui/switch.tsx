"use client";

import * as React from "react";
import { Switch as SwitchPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-200",
        "before:absolute before:-inset-2.5 before:content-['']", // 44px touch target
        // FIX: off track at 3.7:1 against the page (was 1.7:1).
        "data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
        "",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block size-5 rounded-full shadow-md ring-0 transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]",
          "data-[state=checked]:translate-x-5 data-[state=checked]:bg-primary-foreground data-[state=unchecked]:translate-x-0.5 data-[state=unchecked]:bg-white",
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
