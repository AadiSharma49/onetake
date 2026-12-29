"use client";

import { useRef, useState } from "react";
import { useRender } from "@/lib/render/useRender";
import { CutListReview } from "./cut-list-review";

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function RenderPanel({ projectId }: { projectId: string }) {
  const render = useRender(projectId);
  const [copied, setCopied] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const shareUrl =
    render.renderId && typeof window !== "undefined"
      ? `${window.location.origin}/share/${render.renderId}`
      : null;

  async function copyShareLink() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (render.status === "idle") {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Recording saved.</p>
        {render.error && <p className="text-sm text-accent">{render.error}</p>}
        <button
          type="button"
          onClick={render.review}
          className="flex h-12 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
        >
          Create video
        </button>
      </div>
    );
  }

  if (render.status === "reviewing") {
    if (!render.preview) {
      return <p className="text-sm text-zinc-500">Working out what fits the time limit…</p>;
    }
    return (
      <CutListReview
        preview={render.preview}
        vetoed={render.vetoed}
        onToggleVeto={render.toggleVeto}
        onConfirm={render.start}
        onCancel={render.cancelReview}
      />
    );
  }

  if (render.status === "starting" || render.status === "QUEUED" || render.status === "PROCESSING") {
    return (
      <p className="text-sm text-zinc-500">
        Rendering your video — this can take a minute…
      </p>
    );
  }

  if (render.status === "FAILED") {
    return (
      <div className="flex flex-col gap-2">
        <p className="rounded-xl border border-accent/40 bg-accent/5 p-3 text-sm text-accent">
          The render failed. You can try again.
        </p>
        <button
          type="button"
          onClick={render.review}
          className="flex h-12 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground"
        >
          Retry render
        </button>
      </div>
    );
  }

  // DONE
  return (
    <div className="flex flex-col gap-4">
      {render.outputUrl && (
        <video ref={videoRef} controls src={render.outputUrl} className="w-full rounded-2xl" />
      )}

      {render.chapters.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-black/[.08] p-4 dark:border-white/[.145]">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Chapters</span>
          <ul className="flex flex-col gap-1">
            {render.chapters.map((chapter, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    if (videoRef.current) {
                      videoRef.current.currentTime = chapter.atSeconds;
                      videoRef.current.play().catch(() => {});
                    }
                  }}
                  className="text-left text-sm text-zinc-600 underline decoration-dotted hover:text-accent dark:text-zinc-400"
                >
                  {formatTime(chapter.atSeconds)} — {chapter.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {render.deliveryReport && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-black/[.08] p-4 text-sm dark:border-white/[.145] sm:grid-cols-4">
          <div>
            <div className="text-xs text-zinc-500">Pace</div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">
              {render.deliveryReport.wordsPerMinute} wpm
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">Filler words</div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">
              {render.deliveryReport.fillerWordCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">Longest pause</div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">
              {render.deliveryReport.longestPauseSeconds.toFixed(1)}s
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">Trimmed</div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">
              {formatTime(render.deliveryReport.secondsTrimmed)}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-4 text-sm">
        {render.outputUrl && (
          <a href={render.outputUrl} download className="text-accent underline">
            Download video
          </a>
        )}
        {render.srtUrl && (
          <a href={render.srtUrl} download className="text-accent underline">
            Download subtitles
          </a>
        )}
        <button type="button" onClick={copyShareLink} className="text-accent underline">
          {copied ? "Link copied!" : "Copy share link"}
        </button>
        {render.renderId && (
          <a href={`/share/${render.renderId}/scorecard`} target="_blank" rel="noreferrer" className="text-accent underline">
            View scorecard
          </a>
        )}
      </div>
    </div>
  );
}
