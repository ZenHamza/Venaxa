"use client";

import { signIn } from "next-auth/react";
import { siGoogle } from "simple-icons";

import { Button } from "@/components/ui/button";

export function GoogleButton({ label = "Continue with Google", callbackUrl = "/dashboard" }: { label?: string; callbackUrl?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full border-border bg-card/40 text-sm font-medium text-foreground hover:bg-accent"
      onClick={() => void signIn("google", { callbackUrl })}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-4">
        <path d={siGoogle.path} fill="#FFFFFF" />
      </svg>
      {label}
    </Button>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      or
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
