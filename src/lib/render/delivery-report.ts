import { findFillers, findPauses, type Segment, type Word } from "./cut-list";

export interface DeliveryReport {
  originalSeconds: number;
  finalSeconds: number;
  secondsTrimmed: number;
  wordsPerMinute: number;
  fillerWordCount: number;
  longestPauseSeconds: number;
}

function totalDuration(segments: Segment[]): number {
  return segments.reduce((sum, s) => sum + (s.end - s.start), 0);
}

// Deterministic, from the same word-timestamped transcript already used to
// build the cut list - no extra AI call, no extra pass over the recording.
export function buildDeliveryReport(words: Word[], keepRanges: Segment[], cutSeconds: number): DeliveryReport {
  const originalSeconds = words.length > 0 ? words[words.length - 1].end : 0;
  const finalSeconds = totalDuration(keepRanges);
  const fillerWordCount = findFillers(words).length;
  const longestPauseSeconds = findPauses(words).reduce((max, p) => Math.max(max, p.end - p.start), 0);
  const wordsPerMinute = originalSeconds > 0 ? Math.round(words.length / (originalSeconds / 60)) : 0;

  return {
    originalSeconds,
    finalSeconds,
    secondsTrimmed: cutSeconds,
    wordsPerMinute,
    fillerWordCount,
    longestPauseSeconds,
  };
}
