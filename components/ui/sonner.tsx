"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast: "!bg-popover !text-popover-foreground !border-border !rounded-lg !shadow-xl !shadow-black/50",
          description: "!text-muted-foreground",
          actionButton: "!bg-primary !text-primary-foreground",
          icon: "!text-primary",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
