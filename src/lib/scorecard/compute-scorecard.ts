import { findFillers, type Word } from "@/lib/render/cut-list";

export interface ScorecardStats {
  pointsCoveredCount: number;
  pointsTotalCount: number;
  pointsCoveredPct: number;
  fillerCount: number;
  pacingWpm: number;
  originalDurationSeconds: number;
  timeLimitSeconds: number;
}

// Derives shareable stats straight from the mic transcript + points already
// stored on the project - nothing here depends on render-time computation
// (like the cut list), so it's safe and cheap to recompute on every view.
export function computeScorecard(
  words: Word[],
  points: { covered: boolean }[],
  timeLimitSeconds: number
): ScorecardStats {
  const pointsTotalCount = points.length;
  const pointsCoveredCount = points.filter((p) => p.covered).length;
  const pointsCoveredPct =
    pointsTotalCount > 0 ? Math.round((pointsCoveredCount / pointsTotalCount) * 100) : 0;

  const fillerCount = findFillers(words).length;
  const originalDurationSeconds = words.length > 0 ? words[words.length - 1].end : 0;
  const pacingWpm =
    originalDurationSeconds > 0 ? Math.round(words.length / (originalDurationSeconds / 60)) : 0;

  return {
    pointsCoveredCount,
    pointsTotalCount,
    pointsCoveredPct,
    fillerCount,
    pacingWpm,
    originalDurationSeconds,
    timeLimitSeconds,
  };
}
