"use client";

import { motion, useReducedMotion } from "framer-motion";

const WAVE_BARS = [30, 60, 40, 80, 50, 35];

// Hero visual. When a real demo recording exists at /public/hero-demo.mp4 it
// plays here, ambient-looping like Loom's hero (muted, no controls — this is
// a backdrop, not a player). Until that file is supplied, this renders an
// honest video-thumbnail placeholder instead of a fake app mockup: a play
// button and duration/speed chips over a soft scene gradient, same shape a
// real demo card would take, rather than pretending static skeleton bars are
// a screen recording. Drop `hero-demo.mp4` (+ optional `hero-demo-poster.jpg`)
// into /public and this component picks it up automatically — no code change.
export function HeroMedia({ videoSrc, posterSrc }: { videoSrc?: string; posterSrc?: string }) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative mx-auto aspect-video w-full max-w-lg">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-accent/20 blur-3xl"
        animate={reduceMotion ? { opacity: 0.25 } : { opacity: [0.15, 0.3, 0.15] }}
        transition={reduceMotion ? undefined : { duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative h-full overflow-hidden rounded-2xl border border-black/[.08] bg-black shadow-xl shadow-black/10 dark:border-white/[.145]">
        {videoSrc ? (
          <video
            src={videoSrc}
            poster={posterSrc}
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 100% at 15% 10%, #3f3f46 0%, #18181b 45%, #09090b 100%)",
            }}
          />
        )}

        {/* Top chrome — kept even over real video, for brand consistency with
            the in-app recording HUD. */}
        <div className="absolute top-0 left-0 right-0 flex items-center gap-2 bg-gradient-to-b from-black/50 to-transparent px-4 py-3">
          <div className="flex items-center gap-1.5">
            <motion.span
              className="h-2 w-2 rounded-full bg-accent"
              animate={reduceMotion ? { opacity: 1 } : { opacity: [1, 0.3, 1] }}
              transition={reduceMotion ? undefined : { duration: 1.4, repeat: Infinity }}
            />
            <span className="text-[10px] font-medium tracking-wide text-white">REC</span>
            <div className="ml-1 flex h-3 items-end gap-[1.5px]" aria-hidden>
              {WAVE_BARS.map((base, i) => (
                <motion.span
                  key={i}
                  className="w-[2px] rounded-full bg-white/70"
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

        {!videoSrc && (
          <>
            {/* Loom-style centered play affordance — this is the honest
                placeholder: a video-shaped card, not a fake product UI. */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                whileHover={reduceMotion ? undefined : { scale: 1.06 }}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-accent shadow-lg shadow-accent/30"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="ml-1 h-6 w-6 text-accent-foreground">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </motion.div>
            </div>
            <div className="absolute bottom-4 left-4 rounded-md bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
              Demo walkthrough
            </div>
            <div className="absolute bottom-4 right-4 rounded-md bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
              1:00
            </div>
          </>
        )}
      </div>
    </div>
  );
}
