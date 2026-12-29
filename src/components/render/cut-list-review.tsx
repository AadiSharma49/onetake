"use client";

import type { Segment } from "@/lib/render/cut-list";
import type { RenderPreview } from "@/lib/render/useRender";

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function isVetoed(vetoed: Segment[], range: Segment): boolean {
  return vetoed.some((v) => v.start === range.start && v.end === range.end);
}

// Shows exactly which ranges the auto-fit algorithm chose to cut to fit the
// time limit (not filler-word/pause cleanup, which is always-safe and not
// shown here) and lets the user restore any of them. Restoring one doesn't
// just blow the limit — it re-protects that range and the algorithm trims
// an equivalent amount from elsewhere instead, so "guaranteed to fit" stays
// true even after a veto.
export function CutListReview({
  preview,
  vetoed,
  onToggleVeto,
  onConfirm,
  onCancel,
}: {
  preview: RenderPreview;
  vetoed: Segment[];
  onToggleVeto: (range: Segment) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const overLimit = preview.finalSeconds > preview.timeLimitSeconds + 0.5;
  const fillPercent = Math.min(100, (preview.finalSeconds / Math.max(preview.timeLimitSeconds, 1)) * 100);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 rounded-2xl border border-black/[.08] bg-white/60 p-4 text-sm shadow-sm dark:border-white/[.12] dark:bg-white/[0.03]">
        <div className="flex items-center justify-between">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">Final length</span>
          <span className={overLimit ? "font-medium text-accent" : "text-zinc-600 dark:text-zinc-400"}>
            {formatTime(preview.finalSeconds)} / {formatTime(preview.timeLimitSeconds)} limit
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-black/[.06] dark:bg-white/[.08]">
          <div
            className={`h-full rounded-full transition-all ${overLimit ? "bg-accent" : "bg-emerald-500"}`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
      </div>

      {preview.trimmedRanges.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Nothing had to be cut for time — only filler words and pauses were removed.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Cut to fit the time limit — restore anything you don&apos;t want trimmed:
          </span>
          <ul className="flex flex-col gap-2">
            {preview.trimmedRanges.map((range) => {
              const vetoedHere = isVetoed(vetoed, range);
              return (
                <li
                  key={`${range.start}-${range.end}`}
                  className="flex items-start gap-3 rounded-xl border border-black/[.08] bg-white/60 p-3 text-sm shadow-sm dark:border-white/[.12] dark:bg-white/[0.03]"
                >
                  <input
                    type="checkbox"
                    checked={vetoedHere}
                    onChange={() => onToggleVeto({ start: range.start, end: range.end })}
                    className="mt-1"
                  />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs text-zinc-500">
                      {formatTime(range.start)}–{formatTime(range.end)}
                      {vetoedHere && " · restored"}
                    </span>
                    <span
                      className={
                        vetoedHere
                          ? "text-zinc-700 dark:text-zinc-300"
                          : "text-zinc-500 line-through dark:text-zinc-500"
                      }
                    >
                      {range.text || "(no words in this range)"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex h-11 flex-1 items-center justify-center rounded-full border border-black/[.08] text-sm font-medium text-zinc-700 dark:border-white/[.145] dark:text-zinc-300"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={overLimit}
          className="flex h-11 flex-1 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground disabled:opacity-60"
        >
          Confirm and render
        </button>
      </div>
      {overLimit && (
        <p className="text-xs text-accent">
          Restoring this much pushes you over the time limit — the algorithm
          can&apos;t find anything else safe to cut instead. Un-restore
          something to continue.
        </p>
      )}
    </div>
  );
}
