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

  if (lines.length === 0) return null;

  return (
    <div className="max-h-48 overflow-y-auto rounded-2xl border border-white/10 bg-black/40 p-4 backdrop-blur">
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
  );
}
