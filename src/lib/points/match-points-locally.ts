import { tokenize } from "./tokenize";

export interface PointToMatch {
  id: string;
  text: string;
}

const COVERAGE_THRESHOLD = 0.6;

// Own-built replacement for the old Gemini-backed matchCoveredPoints: a
// deterministic token-overlap check instead of an LLM judgment call. Same
// signature, so it's a drop-in swap at the call site. No network call, no
// per-use cost, no external AI dependency - the tradeoff (documented in
// ARCHITECTURE.md) is that heavy paraphrasing ("the effect hook" for
// "useEffect") won't match as reliably as an LLM reading for meaning would.
// A higher threshold than the teleprompter's script matcher (0.6 vs 0.5)
// trades a few more missed matches for fewer false "covered" marks, since
// this result gets persisted to the database rather than just shown live.
export function matchCoveredPoints(transcript: string, points: PointToMatch[]): string[] {
  if (points.length === 0 || !transcript.trim()) return [];

  const spokenTokens = tokenize(transcript);
  const covered: string[] = [];

  for (const point of points) {
    const pointTokens = tokenize(point.text);
    if (pointTokens.size === 0) continue;

    let hits = 0;
    for (const token of pointTokens) {
      if (spokenTokens.has(token)) hits++;
    }

    if (hits / pointTokens.size >= COVERAGE_THRESHOLD) {
      covered.push(point.id);
    }
  }

  return covered;
}
