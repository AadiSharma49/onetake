"use client";

import { useEffect, useRef } from "react";

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// What goes inside the floating Picture-in-Picture window: the three
// things that are otherwise invisible the moment the user is actually
// presenting a different shared tab/window - their own face, the elapsed
// time, and the script to read. Deliberately not reusing CameraBubble /
// RecordingHud here: those are fixed-position overlays sized for a full
// page, this is laid out to fill a small, separate PiP window instead.
export function RecordingPipContent({
  stream,
  elapsedMs,
  scriptLines,
  matchedIndex,
  onStop,
}: {
  stream: MediaStream | null;
  elapsedMs: number;
  scriptLines: string[];
  matchedIndex: number;
  onStop: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const currentRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [matchedIndex]);

  return (
    <div className="flex h-screen w-screen flex-col gap-3 bg-gradient-to-b from-zinc-950 to-black p-3 text-white">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium tabular-nums">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          {formatElapsed(elapsedMs)}
        </div>
        <button
          type="button"
          onClick={onStop}
          className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground"
        >
          Stop
        </button>
      </div>

      {stream && (
        <div className="relative mx-auto h-28 w-28 shrink-0">
          <div className="absolute inset-0 rounded-full ring-2 ring-accent/70" />
          <div className="absolute inset-[3px] overflow-hidden rounded-full">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full scale-x-[-1] object-cover"
            />
          </div>
        </div>
      )}

      {scriptLines.length === 0 ? (
        <div className="flex-1 rounded-xl border border-white/10 bg-black/40 p-3 text-xs text-zinc-500">
          You didn&apos;t add a script for this recording.
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto rounded-xl border border-white/10 bg-black/40 p-3 text-xs leading-relaxed">
          {scriptLines.map((line, i) => {
            const isCurrent = i === matchedIndex + 1;
            const isDone = i <= matchedIndex;
            return (
              <p
                key={i}
                ref={isCurrent ? currentRef : undefined}
                className={
                  isCurrent
                    ? "py-0.5 font-semibold text-white"
                    : isDone
                      ? "py-0.5 text-zinc-600 line-through"
                      : "py-0.5 text-zinc-500"
                }
              >
                {line}
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}
