"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PersonAtDesk } from "./illustrated-person";

type PersonaKey = "founder" | "student" | "manager";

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
          <div className="mx-auto h-48 w-48">
            <PersonAtDesk variant={story.persona} />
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
