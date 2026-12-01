"use client";

import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

/**
 * Aceternity-style "text generate" effect: words resolve from blur one after another.
 * The full text is in the server HTML, so crawlers and screen readers get it immediately.
 */
export function TextGenerate({
  lines,
  highlight = [],
  className,
}: {
  /** Each entry renders on its own line. */
  lines: string[];
  /** Words (exact match, punctuation included) to tint lime. */
  highlight?: string[];
  className?: string;
}) {
  const reduce = useReducedMotion();
  let index = 0;

  return (
    <span className={cn("block", className)}>
      {lines.map((line) => (
        <span key={line} className="block">
          {line.split(" ").map((word, i, arr) => {
            const delay = 0.15 + index++ * 0.07;
            return (
              <motion.span
                key={`${word}-${i}`}
                className={cn("inline-block", highlight.includes(word) && "text-primary")}
                initial={reduce ? false : { opacity: 0, filter: "blur(10px)", y: 8 }}
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
              >
                {word}
                {i < arr.length - 1 ? " " : ""}
              </motion.span>
            );
          })}
        </span>
      ))}
    </span>
  );
}
