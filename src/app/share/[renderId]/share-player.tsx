"use client";

import { useRef } from "react";
import type { Chapter } from "@/lib/render/chapters";

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function SharePlayer({
  outputUrl,
  srtUrl,
  chapters,
}: {
  outputUrl: string;
  srtUrl: string | null;
  chapters: Chapter[];
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <div className="flex flex-col gap-3">
      <video
        ref={videoRef}
        controls
        src={outputUrl}
        className="w-full rounded-2xl border border-black/[.08] dark:border-white/[.145]"
      >
        {srtUrl && <track kind="subtitles" src={srtUrl} default />}
      </video>

      {chapters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {chapters.map((chapter, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (videoRef.current) {
                  videoRef.current.currentTime = chapter.atSeconds;
                  videoRef.current.play().catch(() => {});
                }
              }}
              className="rounded-full border border-black/[.08] px-3 py-1.5 text-xs text-zinc-600 hover:border-accent hover:text-accent dark:border-white/[.145] dark:text-zinc-400"
            >
              {formatTime(chapter.atSeconds)} · {chapter.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
