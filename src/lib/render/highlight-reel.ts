// Own-built, no AI call: picks a short highlight cut out of the points the
// user actually covered, for a second, shareable output alongside the full
// video. Reuses the same located point segments already computed for
// chapters (src/lib/points/locate-point-segments-locally.ts).

import type { Segment } from "@/lib/render/cut-list";
import type { LocatedSegment } from "@/lib/points/locate-point-segments-locally";

const DEFAULT_MAX_SECONDS = 45;
const PADDING_SECONDS = 0.3;

function mergeOverlapping(segments: Segment[]): Segment[] {
  if (segments.length === 0) return [];
  const sorted = [...segments].sort((a, b) => a.start - b.start);
  const merged: Segment[] = [{ ...sorted[0] }];
  for (const seg of sorted.slice(1)) {
    const last = merged[merged.length - 1];
    if (seg.start <= last.end) {
      last.end = Math.max(last.end, seg.end);
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}

// Clips a point segment to what's actually left in the final cut (a point
// can straddle a cut boundary), returning null if none of it survived.
function clipToKeepRanges(segment: Segment, keepRanges: Segment[]): Segment | null {
  let start = Infinity;
  let end = -Infinity;
  for (const range of keepRanges) {
    const overlapStart = Math.max(segment.start, range.start);
    const overlapEnd = Math.min(segment.end, range.end);
    if (overlapEnd > overlapStart) {
      start = Math.min(start, overlapStart);
      end = Math.max(end, overlapEnd);
    }
  }
  return end > start ? { start, end } : null;
}

// Builds a short "best of" cut: covered points in the order they were
// said, padded slightly for breathing room, capped at maxSeconds total.
// Returns [] when there's nothing to highlight (no covered points, or a
// video already shorter than maxSeconds — a highlight reel of the whole
// thing isn't a highlight reel).
export function buildHighlightReel(
  locatedPoints: LocatedSegment[],
  keepRanges: Segment[],
  maxSeconds = DEFAULT_MAX_SECONDS
): Segment[] {
  if (locatedPoints.length === 0) return [];

  const finalSeconds = keepRanges.reduce((sum, r) => sum + (r.end - r.start), 0);
  if (finalSeconds <= maxSeconds) return [];

  const ordered = [...locatedPoints].sort((a, b) => a.start - b.start);
  const picked: Segment[] = [];
  let total = 0;

  for (const point of ordered) {
    const padded = { start: Math.max(0, point.start - PADDING_SECONDS), end: point.end + PADDING_SECONDS };
    const clipped = clipToKeepRanges(padded, keepRanges);
    if (!clipped) continue;

    const duration = clipped.end - clipped.start;
    if (total + duration > maxSeconds) {
      if (total === 0) {
        // The very first point alone is longer than the cap — still worth
        // a highlight, just truncated rather than skipped entirely.
        picked.push({ start: clipped.start, end: clipped.start + maxSeconds });
        total = maxSeconds;
      }
      break;
    }
    picked.push(clipped);
    total += duration;
  }

  return mergeOverlapping(picked);
}
