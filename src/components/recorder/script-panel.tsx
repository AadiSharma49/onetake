"use client";

import { useEffect, useRef } from "react";

// Always-visible script, unlike TeleprompterCue (which only flashes the
// next line on a pause). Some people want to actually read along like a
// real teleprompter rather than be interrupted only when they stall - this
// is that mode, shown at the same time as the cue, not instead of it.
// Same as the cue: rendered into the page only, never part of the captured
// video.
export function ScriptPanel({
  lines,
  matchedIndex,
}: {
  lines: string[];
  matchedIndex: number;
}) {
  const currentRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [matchedIndex]);

  if (lines.length === 0) {
    return (
      <div className="flex flex-col gap-2 rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-lg shadow-black/40 backdrop-blur-xl">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Script
        </span>
        <p className="text-sm text-zinc-500">You didn&apos;t add a script for this recording.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-lg shadow-black/40 backdrop-blur-xl">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        Script
      </span>
      <div className="max-h-48 overflow-y-auto">
        {lines.map((line, i) => {
          const isCurrent = i === matchedIndex + 1;
          const isDone = i <= matchedIndex;
          return (
            <p
              key={i}
              ref={isCurrent ? currentRef : undefined}
              className={
                isCurrent
                  ? "py-1 text-base font-semibold text-white"
                  : isDone
                    ? "py-1 text-sm text-zinc-600 line-through"
                    : "py-1 text-sm text-zinc-500"
              }
            >
              {line}
            </p>
          );
        })}
      </div>
    </div>
  );
}
