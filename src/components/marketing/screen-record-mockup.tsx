"use client";

import { motion, useReducedMotion } from "framer-motion";

// Decorative hero visual: a looping mockup of a screen recording zooming in
// on a highlighted line, with the camera bubble from the real screen+camera
// render layout. Framer-motion only - no video asset needed until there's
// real product footage to swap in.
export function ScreenRecordMockup() {
  const reduceMotion = useReducedMotion();

  const timing = {
    duration: 6,
    repeat: Infinity,
    times: [0, 0.15, 0.45, 0.75, 1],
    ease: "easeInOut" as const,
  };

  const zoomAnimate = reduceMotion
    ? { scale: 1.2, x: -18, y: -10 }
    : { scale: [1, 1, 1.22, 1.22, 1], x: [0, 0, -18, -18, 0], y: [0, 0, -10, -10, 0] };

  const cursorAnimate = reduceMotion
    ? { top: "46%", left: "58%", opacity: 1 }
    : {
        top: ["70%", "70%", "46%", "46%", "70%"],
        left: ["20%", "20%", "58%", "58%", "20%"],
        opacity: [0, 1, 1, 1, 0],
      };

  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-md overflow-hidden rounded-2xl border border-black/[.08] bg-white shadow-xl shadow-black/5 dark:border-white/[.145] dark:bg-[#0a0a0a]">
      <div className="flex items-center gap-2 border-b border-black/[.08] px-4 py-3 dark:border-white/[.145]">
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <div className="ml-3 flex-1 rounded-full bg-zinc-100 py-1 text-center text-[10px] text-zinc-400 dark:bg-zinc-900">
          your-project.app
        </div>
        <div className="ml-3 flex items-center gap-1.5">
          <motion.span
            className="h-2 w-2 rounded-full bg-accent"
            animate={reduceMotion ? { opacity: 1 } : { opacity: [1, 0.3, 1] }}
            transition={reduceMotion ? undefined : { duration: 1.4, repeat: Infinity }}
          />
          <span className="text-[10px] font-medium text-accent">REC</span>
        </div>
      </div>

      <motion.div
        className="relative h-[calc(100%-44px)] origin-center p-6"
        animate={zoomAnimate}
        transition={timing}
      >
        <div className="h-3 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-3 h-3 w-5/6 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-3 h-3 w-1/2 rounded bg-accent/30" />
        <div className="mt-6 h-3 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-3 h-3 w-2/5 rounded bg-zinc-200 dark:bg-zinc-800" />
      </motion.div>

      <motion.div
        className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-accent/20"
        animate={cursorAnimate}
        transition={timing}
      />

      {/* Camera bubble - mirrors the real screen+camera corner-bubble layout */}
      <div className="absolute bottom-4 right-4 flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-xs font-medium text-white shadow-lg dark:border-[#0a0a0a]">
        you
      </div>
    </div>
  );
}
