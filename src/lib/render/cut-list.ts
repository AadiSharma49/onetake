// Builds the v1 render cut list from a word-timestamped transcript (Groq's
// verbose_json shape — see worker/transcribe.py) plus any segments that must
// be kept because they cover a required point (see locate-point-segments.ts).
//
// Algorithm: strip filler words and long pauses first (cheap, always safe).
// If that alone doesn't get under the time limit, trim additional time from
// the end of the timeline backward, skipping over any protected segment
// rather than cutting into it.

export interface Word {
  word: string;
  start: number;
  end: number;
}

export interface Segment {
  start: number;
  end: number;
}

const FILLER_WORDS = new Set([
  "um", "umm", "uh", "uhh", "uhm", "er", "erm", "hmm",
  "like", "basically", "literally", "actually",
]);

const DEFAULT_PAUSE_THRESHOLD_SECONDS = 1.5;

export function findFillers(words: Word[]): Segment[] {
  return words
    .filter((w) => FILLER_WORDS.has(w.word.trim().toLowerCase().replace(/[.,!?]+$/, "")))
    .map((w) => ({ start: w.start, end: w.end }));
}

export function findPauses(
  words: Word[],
  thresholdSeconds = DEFAULT_PAUSE_THRESHOLD_SECONDS
): Segment[] {
  const pauses: Segment[] = [];
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].start - words[i - 1].end;
    if (gap > thresholdSeconds) {
      pauses.push({ start: words[i - 1].end, end: words[i].start });
    }
  }
  return pauses;
}

function mergeOverlapping(segments: Segment[]): Segment[] {
  if (segments.length === 0) return [];
  const sorted = [...segments].sort((a, b) => a.start - b.start);
  const merged: Segment[] = [sorted[0]];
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

// The gaps between (and around) a sorted, merged set of segments, within [0, end].
function complement(segments: Segment[], end: number): Segment[] {
  const gaps: Segment[] = [];
  let cursor = 0;
  for (const seg of segments) {
    if (seg.start > cursor) gaps.push({ start: cursor, end: seg.start });
    cursor = Math.max(cursor, seg.end);
  }
  if (cursor < end) gaps.push({ start: cursor, end });
  return gaps;
}

function totalDuration(segments: Segment[]): number {
  return segments.reduce((sum, s) => sum + (s.end - s.start), 0);
}

export interface CutListResult {
  keepRanges: Segment[];
  cutSeconds: number;
  // Only the ranges removed specifically to fit the time limit - distinct
  // from filler/pause cleanup, which is always-safe and not meant to be
  // second-guessed. These are the ones worth showing a user to review or
  // veto, since they're actual content, not dead air.
  trimmedRanges: Segment[];
}

export function buildCutList(
  words: Word[],
  protectedSegments: Segment[],
  timeLimitSeconds: number
): CutListResult {
  const timelineEnd = words.length > 0 ? words[words.length - 1].end : 0;
  if (timelineEnd === 0) {
    return { keepRanges: [], cutSeconds: 0, trimmedRanges: [] };
  }

  let cuts = mergeOverlapping([...findFillers(words), ...findPauses(words)]);
  const keptAfterCleanup = timelineEnd - totalDuration(cuts);
  const trimmedRanges: Segment[] = [];

  if (keptAfterCleanup > timeLimitSeconds) {
    let excess = keptAfterCleanup - timeLimitSeconds;
    const protectedMerged = mergeOverlapping(protectedSegments);
    // Removable time is everything not already cut and not protected,
    // consumed from the end of the timeline backward.
    const removable = complement(mergeOverlapping([...cuts, ...protectedMerged]), timelineEnd).sort(
      (a, b) => b.end - a.end
    );

    for (const span of removable) {
      if (excess <= 0) break;
      const spanDuration = span.end - span.start;
      const take = Math.min(spanDuration, excess);
      const trimmed = { start: span.end - take, end: span.end };
      cuts.push(trimmed);
      trimmedRanges.push(trimmed);
      excess -= take;
    }
    cuts = mergeOverlapping(cuts);
  }

  const keepRanges = complement(cuts, timelineEnd).filter((r) => r.end - r.start > 0.05);
  return { keepRanges, cutSeconds: totalDuration(cuts), trimmedRanges };
}
