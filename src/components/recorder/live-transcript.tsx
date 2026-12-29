"use client";

import { useEffect, useRef } from "react";

export function LiveTranscript({
  lines,
  interimText,
  isSupported,
}: {
  lines: string[];
  interimText: string;
  isSupported: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines, interimText]);

  if (!isSupported) {
    return (
      <p className="text-xs text-zinc-500">
        Live transcript isn&apos;t available — this browser doesn&apos;t
        support recording a mic chunk (needs MediaRecorder). Recording
        itself is unaffected.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-lg shadow-black/40 backdrop-blur-xl">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        Transcript
      </span>
      <div ref={scrollRef} className="max-h-40 overflow-y-auto text-sm text-zinc-400">
        {lines.length === 0 && !interimText ? (
          <span className="text-zinc-600">Listening…</span>
        ) : (
          <>
            {lines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            {interimText && <p className="text-zinc-600">{interimText}</p>}
          </>
        )}
      </div>
    </div>
  );
}
