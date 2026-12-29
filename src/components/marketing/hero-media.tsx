"use client";

import { motion, useReducedMotion } from "framer-motion";

const WAVE_BARS = [30, 60, 40, 80, 50, 35, 65, 45];

const POINTS = [
  { label: "Intro + who you are", done: true },
  { label: "What the project does", done: true },
  { label: "Why it matters", done: false },
  { label: "Call to action", done: false },
];

// Hero visual. Rather than fake a screen recording or a stock-footage talking
// head (neither of which can honestly show the real product), this is a live
// mockup of OneTake's own recording HUD: the points checklist ticking off and
// a countdown ring, the two things that are actually the product's USP. It's
// clearly a UI illustration, not a claim that this is footage of someone
// using the app.
export function HeroMedia() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative mx-auto aspect-video w-full max-w-lg">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-accent/20 blur-3xl"
        animate={reduceMotion ? { opacity: 0.25 } : { opacity: [0.15, 0.3, 0.15] }}
        transition={reduceMotion ? undefined : { duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />

      <div
        className="relative h-full overflow-hidden rounded-2xl border border-black/[.08] shadow-xl shadow-black/10 dark:border-white/[.145]"
        style={{
          background: "radial-gradient(120% 100% at 15% 10%, #3f3f46 0%, #18181b 45%, #09090b 100%)",
        }}
      >
        {/* Top chrome */}
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/40 to-transparent px-4 py-3">
          <div className="flex items-center gap-1.5">
            <motion.span
              className="h-2 w-2 rounded-full bg-accent"
              animate={reduceMotion ? { opacity: 1 } : { opacity: [1, 0.3, 1] }}
              transition={reduceMotion ? undefined : { duration: 1.4, repeat: Infinity }}
            />
            <span className="text-[10px] font-medium tracking-wide text-white">REC</span>
          </div>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/80">
            0:42 left
          </span>
        </div>

        <div className="flex h-full items-center gap-4 px-5 pt-10 pb-5">
          {/* Points checklist — the live tracker */}
          <div className="flex-1 space-y-2">
            {POINTS.map((point, i) => (
              <motion.div
                key={point.label}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.1, duration: 0.3 }}
                className="flex items-center gap-2 rounded-lg bg-white/[.06] px-2.5 py-1.5"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] ${
                    point.done ? "bg-accent text-accent-foreground" : "border border-white/25 text-transparent"
                  }`}
                >
                  ✓
                </span>
                <span
                  className={`truncate text-[11px] ${point.done ? "text-white/90 line-through decoration-white/40" : "text-white/55"}`}
                >
                  {point.label}
                </span>
              </motion.div>
            ))}
          </div>

          {/* Waveform — mic is live */}
          <div className="flex h-10 items-end gap-[3px]" aria-hidden>
            {WAVE_BARS.map((base, i) => (
              <motion.span
                key={i}
                className="w-[3px] rounded-full bg-accent/80"
                animate={reduceMotion ? { height: "40%" } : { height: [`${base}%`, "100%", `${base}%`] }}
                transition={
                  reduceMotion
                    ? undefined
                    : { duration: 0.6 + (i % 3) * 0.15, repeat: Infinity, delay: i * 0.08, ease: "easeInOut" }
                }
              />
            ))}
          </div>
        </div>

        <div className="absolute bottom-3 left-4 rounded-md bg-black/50 px-2 py-1 text-[10px] font-medium text-white/80 backdrop-blur-sm">
          2 of 4 points hit
        </div>
      </div>
    </div>
  );
}
