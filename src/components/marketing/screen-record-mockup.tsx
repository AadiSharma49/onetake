"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const LOOP_MS = 6000;
const WAVE_BARS = [30, 60, 40, 80, 50, 35];

// Illustrated (not photographic) presenter avatars - each preset below is a
// different use case the product fits, so the "who's presenting" bubble
// should look like a different person each time rather than one generic
// "you" circle.
function Avatar({ variant }: { variant: "founder" | "engineer" | "analyst" }) {
  const palettes = {
    founder: { skin: "#e8b48a", hair: "#2b2320", shirt: "#3457d5" },
    engineer: { skin: "#f0c8a0", hair: "#1a1a1a", shirt: "#2e7d4f" },
    analyst: { skin: "#c88a5e", hair: "#17120d", shirt: "#8a3ffc" },
  } as const;
  const { skin, hair, shirt } = palettes[variant];

  return (
    <svg viewBox="0 0 56 56" className="h-full w-full" aria-hidden>
      <circle cx="28" cy="28" r="28" fill={shirt} opacity={0.15} />
      {/* shoulders/shirt */}
      <path d="M8 54c0-11 9-17 20-17s20 6 20 17z" fill={shirt} />
      {variant === "analyst" && (
        <rect x="14" y="36" width="28" height="4" rx="2" fill={shirt} opacity={0.6} />
      )}
      {/* neck */}
      <rect x="23" y="28" width="10" height="10" fill={skin} />
      {/* head */}
      <circle cx="28" cy="20" r="12" fill={skin} />
      {/* hair, shaped differently per persona */}
      {variant === "founder" && (
        <path d="M16 18a12 12 0 0 1 24 0c0-2-2-9-12-9s-12 7-12 9z" fill={hair} />
      )}
      {variant === "engineer" && (
        <path d="M15 16a13 13 0 0 1 26 0c-3-3-8-2-13-2s-10-1-13 2z" fill={hair} />
      )}
      {variant === "analyst" && (
        <>
          <path d="M16 15a12 12 0 0 1 24 0v3c-3-4-8-5-12-5s-9 1-12 5z" fill={hair} />
          <rect x="17" y="18" width="10" height="3" rx="1.5" fill="#1a1a1a" opacity={0.85} />
          <rect x="29" y="18" width="10" height="3" rx="1.5" fill="#1a1a1a" opacity={0.85} />
        </>
      )}
    </svg>
  );
}

const PRESETS = [
  {
    label: "pitch-deck.app",
    avatar: "founder" as const,
    cue: "46%",
    cursorLeft: "52%",
    content: (
      <>
        <div className="h-4 w-4/5 rounded bg-zinc-800 dark:bg-zinc-100" />
        <div className="mt-4 h-2.5 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-2 h-2.5 w-11/12 rounded bg-accent/30" />
        <div className="mt-2 h-2.5 w-5/6 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-5 flex gap-2">
          <div className="h-10 flex-1 rounded-lg bg-zinc-100 dark:bg-zinc-900" />
          <div className="h-10 flex-1 rounded-lg bg-zinc-100 dark:bg-zinc-900" />
          <div className="h-10 flex-1 rounded-lg bg-zinc-100 dark:bg-zinc-900" />
        </div>
      </>
    ),
  },
  {
    label: "walkthrough.tsx",
    avatar: "engineer" as const,
    cue: "38%",
    cursorLeft: "66%",
    content: (
      <pre className="font-mono text-[11px] leading-[1.7] text-zinc-700 dark:text-zinc-300">
        <div>
          <span className="text-fuchsia-600 dark:text-fuchsia-400">export function</span>{" "}
          <span className="text-blue-600 dark:text-blue-400">renderClip</span>(take) {"{"}
        </div>
        <div className="rounded bg-accent/15 pl-2">
          {"  "}
          <span className="text-fuchsia-600 dark:text-fuchsia-400">const</span> cut ={" "}
          <span className="text-blue-600 dark:text-blue-400">trimSilence</span>(take);
        </div>
        <div className="pl-2">
          {"  "}
          <span className="text-fuchsia-600 dark:text-fuchsia-400">return</span> cut;
        </div>
        <div>{"}"}</div>
      </pre>
    ),
  },
  {
    label: "dashboard.app",
    avatar: "analyst" as const,
    cue: "54%",
    cursorLeft: "40%",
    content: (
      <>
        <div className="flex gap-2">
          <div className="flex-1 rounded-lg bg-zinc-100 p-2 dark:bg-zinc-900">
            <div className="h-1.5 w-1/2 rounded bg-zinc-300 dark:bg-zinc-700" />
            <div className="mt-2 h-3 w-2/3 rounded bg-accent/40" />
          </div>
          <div className="flex-1 rounded-lg bg-zinc-100 p-2 dark:bg-zinc-900">
            <div className="h-1.5 w-1/2 rounded bg-zinc-300 dark:bg-zinc-700" />
            <div className="mt-2 h-3 w-1/2 rounded bg-zinc-300 dark:bg-zinc-700" />
          </div>
        </div>
        <div className="mt-4 flex h-16 items-end gap-1.5">
          {[40, 65, 50, 80, 60, 90].map((h, i) => (
            <div
              key={i}
              className={`flex-1 rounded-t ${i === 3 ? "bg-accent/50" : "bg-zinc-200 dark:bg-zinc-800"}`}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </>
    ),
  },
];

// Decorative hero visual: a looping mockup of a screen recording zooming in
// on a highlighted line, with the camera bubble from the real screen+camera
// render layout. Cycles through a few use cases (pitch deck, code
// walkthrough, dashboard demo) with a different illustrated presenter each
// time, since the product isn't built for just one kind of video.
export function ScreenRecordMockup() {
  const reduceMotion = useReducedMotion();
  const [presetIndex, setPresetIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => {
      setPresetIndex((i) => (i + 1) % PRESETS.length);
    }, LOOP_MS);
    return () => clearInterval(id);
  }, [reduceMotion]);

  const preset = PRESETS[presetIndex];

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
    ? { top: preset.cue, left: preset.cursorLeft, opacity: 1 }
    : {
        top: ["70%", "70%", preset.cue, preset.cue, "70%"],
        left: ["20%", "20%", preset.cursorLeft, preset.cursorLeft, "20%"],
        opacity: [0, 1, 1, 1, 0],
      };

  return (
    <div className="relative mx-auto aspect-[4/3] w-full max-w-md">
      {/* Ambient glow behind the frame - reads as "this is live", not a
          static screenshot. */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-accent/20 blur-3xl"
        animate={reduceMotion ? { opacity: 0.25 } : { opacity: [0.15, 0.3, 0.15] }}
        transition={reduceMotion ? undefined : { duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="relative h-full overflow-hidden rounded-2xl border border-black/[.08] bg-white shadow-xl shadow-black/5 dark:border-white/[.145] dark:bg-[#0a0a0a]">
      <div className="flex items-center gap-2 border-b border-black/[.08] px-4 py-3 dark:border-white/[.145]">
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        <AnimatePresence mode="wait">
          <motion.div
            key={preset.label}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="ml-3 flex-1 rounded-full bg-zinc-100 py-1 text-center text-[10px] text-zinc-400 dark:bg-zinc-900"
          >
            {preset.label}
          </motion.div>
        </AnimatePresence>
        <div className="ml-3 flex items-center gap-1.5">
          <motion.span
            className="h-2 w-2 rounded-full bg-accent"
            animate={reduceMotion ? { opacity: 1 } : { opacity: [1, 0.3, 1] }}
            transition={reduceMotion ? undefined : { duration: 1.4, repeat: Infinity }}
          />
          <span className="text-[10px] font-medium text-accent">REC</span>
          {/* Mic waveform - sells "live" harder than a static REC dot alone */}
          <div className="ml-1 flex h-3 items-end gap-[1.5px]" aria-hidden>
            {WAVE_BARS.map((base, i) => (
              <motion.span
                key={i}
                className="w-[2px] rounded-full bg-accent/70"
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
      </div>

      <motion.div
        className="relative h-[calc(100%-44px)] origin-center p-6"
        animate={zoomAnimate}
        transition={timing}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={preset.label}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {preset.content}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <motion.div
        className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-accent/20"
        animate={cursorAnimate}
        transition={timing}
      />

      {/* Camera bubble - mirrors the real screen+camera corner-bubble layout */}
      <div className="absolute bottom-4 right-4 h-14 w-14 overflow-hidden rounded-full border-2 border-white bg-zinc-100 shadow-lg dark:border-[#0a0a0a] dark:bg-zinc-900">
        <AnimatePresence mode="wait">
          <motion.div
            key={preset.avatar}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full"
          >
            <Avatar variant={preset.avatar} />
          </motion.div>
        </AnimatePresence>
      </div>
      </div>
    </div>
  );
}
