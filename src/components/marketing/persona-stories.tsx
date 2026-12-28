"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

type PersonaKey = "founder" | "student" | "manager";

// Same illustrated-avatar approach as the hero mockup, extended with two more
// personas so the "who is this for" story isn't just one generic person.
function PersonaFigure({ persona }: { persona: PersonaKey }) {
  const palettes = {
    founder: { skin: "#e8b48a", hair: "#2b2320", shirt: "#3457d5" },
    student: { skin: "#f0c8a0", hair: "#3d2b1f", shirt: "#e8362b" },
    manager: { skin: "#c88a5e", hair: "#17120d", shirt: "#1f8a5f" },
  } as const;
  const { skin, hair, shirt } = palettes[persona];

  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden>
      {/* desk */}
      <rect x="4" y="94" width="112" height="6" rx="2" fill="currentColor" className="text-zinc-200 dark:text-zinc-800" />
      {/* monitor showing a tiny OneTake REC frame, so the illustration reads
          as "sitting at a desktop running OneTake" rather than a bare bust */}
      <rect x="30" y="46" width="60" height="40" rx="4" className="fill-white dark:fill-[#0a0a0a]" stroke="currentColor" strokeWidth="2" style={{ color: "var(--accent)" }} opacity={0.5} />
      <rect x="35" y="51" width="50" height="26" rx="2" fill={shirt} opacity={0.12} />
      <circle cx="41" cy="56" r="2" fill="#e8362b" />
      <rect x="46" y="55" width="20" height="2" rx="1" className="fill-zinc-300 dark:fill-zinc-700" />
      <rect x="39" y="62" width="42" height="2" rx="1" className="fill-zinc-300 dark:fill-zinc-700" />
      <rect x="39" y="67" width="30" height="2" rx="1" className="fill-zinc-300 dark:fill-zinc-700" />
      <rect x="58" y="86" width="4" height="8" className="fill-zinc-300 dark:fill-zinc-700" />

      {/* person, sat lower/further back behind the monitor */}
      <path d="M12 118c0-16 13-26 30-26s30 10 30 26z" fill={shirt} />
      <rect x="34" y="78" width="16" height="16" fill={skin} />
      <circle cx="42" cy="66" r="18" fill={skin} />
      {persona === "founder" && <path d="M24 64a18 18 0 0 1 36 0c0-3-3-13-18-13s-18 10-18 13z" fill={hair} />}
      {persona === "student" && (
        <>
          <path d="M23 62a19 19 0 0 1 38 0c-4-5-12-3-19-3s-15-2-19 3z" fill={hair} />
          <rect x="27" y="40" width="30" height="7" rx="3.5" fill={shirt} />
        </>
      )}
      {persona === "manager" && (
        <>
          <path d="M23 60a19 19 0 0 1 38 2v4c-4-6-12-7-19-7s-15 1-19 7z" fill={hair} />
          <rect x="27" y="68" width="16" height="4" rx="2" fill="#1a1a1a" opacity={0.8} />
          <rect x="41" y="68" width="16" height="4" rx="2" fill="#1a1a1a" opacity={0.8} />
        </>
      )}
    </svg>
  );
}

const STORIES: {
  persona: PersonaKey;
  who: string;
  caption: string;
  beats: [string, string, string];
}[] = [
  {
    persona: "founder",
    who: "A founder",
    caption: "recording a 60-second investor intro",
    beats: [
      "Sits down, pastes the pitch points + a 60s limit into a new project.",
      "Records straight through — stumbles on a sentence, just keeps going.",
      "Gets back one clean take, every point hit, exactly 60 seconds.",
    ],
  },
  {
    persona: "student",
    who: "A student",
    caption: "submitting a 2-minute application video",
    beats: [
      "Opens OneTake between classes, adds the 3 prompts the application asks for.",
      "Rambles a bit, re-records one answer without starting over.",
      "Downloads a tight 2-minute video that answers everything asked.",
    ],
  },
  {
    persona: "manager",
    who: "A manager",
    caption: "sending a weekly update to a remote team",
    beats: [
      "Jots down 4 bullet points the update has to cover, sets a 90s cap.",
      "Talks through the screen share once, no retakes for small slips.",
      "Shares a short, on-time update instead of a 6-minute ramble.",
    ],
  },
];

export function PersonaStories() {
  const [active, setActive] = useState(0);
  const story = STORIES[active];

  return (
    <div className="mt-12">
      <div className="flex flex-wrap gap-2">
        {STORIES.map((s, i) => (
          <button
            key={s.persona}
            type="button"
            onClick={() => setActive(i)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              i === active
                ? "border-accent bg-accent text-accent-foreground"
                : "border-black/[.08] text-zinc-600 hover:border-accent/40 dark:border-white/[.145] dark:text-zinc-400"
            }`}
          >
            {s.who}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={story.persona}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center"
        >
          <div className="mx-auto h-48 w-48 text-accent/60">
            <PersonaFigure persona={story.persona} />
          </div>
          <div>
            <p className="text-sm font-medium text-accent">
              {story.who}, {story.caption}
            </p>
            <ol className="mt-4 space-y-4">
              {story.beats.map((beat, i) => (
                <li key={beat} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                    {i + 1}
                  </span>
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">{beat}</span>
                </li>
              ))}
            </ol>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
