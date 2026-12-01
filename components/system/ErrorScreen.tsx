"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Home, RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Props = {
  code: string;
  title: string;
  description: string;
  /** Present on 500 boundaries only. */
  reset?: () => void;
  reference?: string;
  compact?: boolean;
};

export function ErrorScreen({ code, title, description, reset, reference, compact = false }: Props) {
  const reduce = useReducedMotion();
  const router = useRouter();

  const rise = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
      };

  return (
    <main
      id="main"
      className={cn(
        "relative isolate overflow-hidden",
        compact ? "grid place-items-center py-20" : "grid min-h-dvh place-items-center px-4 py-20",
      )}
    >
      {/* Backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_45%,black_20%,transparent_75%)]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <motion.span
          className="absolute left-1/2 top-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/[0.07] blur-3xl"
          animate={reduce ? undefined : { scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.span
          className="absolute left-[18%] top-[22%] size-32 rounded-full border border-primary/20"
          animate={reduce ? undefined : { y: [0, -18, 0], rotate: [0, 12, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.span
          className="absolute right-[16%] bottom-[24%] size-24 rounded-2xl border border-white/10"
          animate={reduce ? undefined : { y: [0, 16, 0], rotate: [0, -14, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="mx-auto flex w-full max-w-xl flex-col items-center text-center">
        <motion.p
          {...rise}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="font-mono text-[13px] uppercase tracking-[0.35em] text-muted-foreground"
        >
          Venaxa
        </motion.p>

        <motion.h1
          {...rise}
          transition={{ duration: 0.6, delay: 0.05, ease: "easeOut" }}
          className="mt-6 bg-gradient-to-b from-foreground via-foreground to-primary/70 bg-clip-text text-[92px] font-semibold leading-none tracking-[-0.06em] text-transparent sm:text-[132px]"
        >
          {code}
        </motion.h1>

        <motion.div
          aria-hidden
          className="mt-4 h-px w-24 bg-gradient-to-r from-transparent via-primary to-transparent"
          initial={reduce ? false : { scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: "easeOut" }}
        />

        <motion.h2
          {...rise}
          transition={{ duration: 0.5, delay: 0.12, ease: "easeOut" }}
          className="mt-6 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
        >
          {title}
        </motion.h2>

        <motion.p
          {...rise}
          transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
          className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base"
        >
          {description}
        </motion.p>

        {reference ? (
          <p className="mt-3 font-mono text-xs text-muted-foreground/70">Reference {reference}</p>
        ) : null}

        <motion.div
          {...rise}
          transition={{ duration: 0.5, delay: 0.28, ease: "easeOut" }}
          className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
        >
          <Button asChild size="lg" className="shadow-glow">
            <Link href="/">
              <Home aria-hidden />
              Back to homepage
            </Link>
          </Button>
          {reset ? (
            <Button size="lg" variant="outline" onClick={reset}>
              <RotateCcw aria-hidden />
              Try again
            </Button>
          ) : (
            <Button size="lg" variant="outline" onClick={() => router.back()}>
              <ArrowLeft aria-hidden />
              Go back
            </Button>
          )}
        </motion.div>
      </div>
    </main>
  );
}
