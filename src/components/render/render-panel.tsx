"use client";

import { useState } from "react";
import { useRender } from "@/lib/render/useRender";

export function RenderPanel({ projectId }: { projectId: string }) {
  const render = useRender(projectId);
  const [copied, setCopied] = useState(false);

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

  if (render.status === "idle" || render.status === "starting") {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Recording saved.</p>
        {render.error && <p className="text-sm text-accent">{render.error}</p>}
        <button
          type="button"
          onClick={render.start}
          disabled={render.status === "starting"}
          className="flex h-12 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
        >
          {render.status === "starting" ? "Starting…" : "Create video"}
        </button>
      </div>
    );
  }

  if (render.status === "QUEUED" || render.status === "PROCESSING") {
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
          onClick={render.start}
          className="flex h-12 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground"
        >
          Retry render
        </button>
      </div>
    );
  }

  // DONE
  return (
    <div className="flex flex-col gap-3">
      {render.outputUrl && (
        <video controls src={render.outputUrl} className="w-full rounded-2xl" />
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
