"use client";

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function PointsTracker({
  points,
  elapsedMs,
  timeLimitSeconds,
}: {
  points: { id: string; text: string; covered: boolean }[];
  elapsedMs: number;
  timeLimitSeconds: number;
}) {
  const limitMs = timeLimitSeconds * 1000;
  const remainingMs = limitMs - elapsedMs;
  const overLimit = remainingMs < 0;
  const progress = Math.min(elapsedMs / limitMs, 1);

  const coveredCount = points.filter((p) => p.covered).length;

  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-lg shadow-black/40 backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Time left
        </span>
        <span
          className={`font-mono text-lg font-semibold tabular-nums ${overLimit ? "text-accent" : "text-white"}`}
        >
          {overLimit ? `+${formatTime(-remainingMs)}` : formatTime(remainingMs)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            overLimit ? "bg-accent" : "bg-gradient-to-r from-accent to-white"
          }`}
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {points.length > 0 && (
        <div className="flex flex-col gap-2.5 border-t border-white/10 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Points {coveredCount}/{points.length}
          </span>
          <ul className="flex flex-col gap-2">
            {points.map((point) => (
              <li
                key={point.id}
                className={`flex items-start gap-2.5 text-sm transition-colors ${
                  point.covered ? "text-zinc-500 line-through" : "text-zinc-200"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[10px] transition-colors ${
                    point.covered
                      ? "bg-accent text-accent-foreground"
                      : "border border-white/25 bg-white/5"
                  }`}
                >
                  {point.covered ? "✓" : ""}
                </span>
                {point.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
