"use client";

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

// Floating bottom-center control pill - the Loom/Zoom-style toolbar this
// app was missing. Replaces the old full-width bordered box that pushed
// down the rest of the page; this floats over the studio backdrop instead.
export function RecordingHud({
  elapsedMs,
  onStop,
  onPopOut,
}: {
  elapsedMs: number;
  onStop: () => void;
  onPopOut?: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-6">
      <div className="flex items-center gap-4 rounded-full border border-white/10 bg-black/80 py-2.5 pl-5 pr-2.5 shadow-2xl backdrop-blur-lg">
        <div className="flex items-center gap-2 text-sm font-medium tabular-nums text-white">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
          </span>
          {formatElapsed(elapsedMs)}
        </div>
        {onPopOut && (
          <button
            type="button"
            onClick={onPopOut}
            className="rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
            title="Keep your face and script visible while you present another tab or window"
          >
            Float on top ↗
          </button>
        )}
        <button
          type="button"
          onClick={onStop}
          className="flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
        >
          <span className="h-2.5 w-2.5 rounded-[3px] bg-accent-foreground" />
          Stop
        </button>
      </div>
    </div>
  );
}
