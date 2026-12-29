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
      <div className="flex flex-col gap-3 rounded-2xl border border-black/[.08] bg-white/60 p-5 shadow-sm dark:border-white/[.12] dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Recording saved</p>
        </div>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Next, review what gets trimmed to fit your time limit before it renders.
        </p>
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
    const label =
      render.status === "starting"
        ? "Starting…"
        : render.status === "QUEUED"
          ? "Queued…"
          : "Rendering…";
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-black/[.08] bg-white/60 p-8 text-center shadow-sm dark:border-white/[.12] dark:bg-white/[0.03]">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-accent/30 border-t-accent" />
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{label}</p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Cutting the video down and burning in subtitles — this can take a minute.
        </p>
      </div>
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
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Your video is ready</p>
      </div>

      {render.outputUrl && (
        <video
          ref={videoRef}
          controls
          src={render.outputUrl}
          className="w-full rounded-2xl border border-black/[.08] dark:border-white/[.12]"
        />
      )}

      {render.chapters.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-black/[.08] bg-white/60 p-4 shadow-sm dark:border-white/[.12] dark:bg-white/[0.03]">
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
                  className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left text-sm text-zinc-600 hover:bg-black/[.03] hover:text-accent dark:text-zinc-400 dark:hover:bg-white/[.05]"
                >
                  <span className="rounded-full bg-black/[.05] px-2 py-0.5 text-xs tabular-nums text-zinc-500 dark:bg-white/[.08] dark:text-zinc-400">
                    {formatTime(chapter.atSeconds)}
                  </span>
                  {chapter.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {render.deliveryReport && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-black/[.08] bg-white/60 p-4 text-sm shadow-sm dark:border-white/[.12] dark:bg-white/[0.03] sm:grid-cols-4">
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

      {render.highlightUrl && (
        <div className="flex flex-col gap-2 rounded-2xl border border-black/[.08] bg-white/60 p-4 shadow-sm dark:border-white/[.12] dark:bg-white/[0.03]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Highlight reel</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Auto-cut from your best-covered points
            </span>
          </div>
          <video
            controls
            src={render.highlightUrl}
            className="w-full rounded-xl border border-black/[.08] dark:border-white/[.12]"
          />
          <a href={render.highlightUrl} download className="self-start text-sm text-accent underline">
            Download highlight reel
          </a>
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
