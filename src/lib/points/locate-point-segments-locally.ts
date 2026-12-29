import type { Segment, Word } from "@/lib/render/cut-list";
import { normalizeWord, tokenize } from "./tokenize";

export interface CoveredPoint {
  id: string;
  text: string;
}

// How far apart two word-matches can be and still count as "the same
// mention" rather than two unrelated, coincidental word hits far apart in
// the recording.
const MAX_GAP_WORDS = 12;
// Padding (in words) kept on each side of a located mention, so the cut
// doesn't land exactly on the matched word and clip part of the sentence.
const PADDING_WORDS = 2;

interface Cluster {
  startIndex: number;
  endIndex: number;
  matchCount: number;
}

function clusterMatches(matchedIndices: number[]): Cluster[] {
  const clusters: Cluster[] = [];
  for (const index of matchedIndices) {
    const last = clusters[clusters.length - 1];
    if (last && index - last.endIndex <= MAX_GAP_WORDS) {
      last.endIndex = index;
      last.matchCount++;
    } else {
      clusters.push({ startIndex: index, endIndex: index, matchCount: 1 });
    }
  }
  return clusters;
}

function bestCluster(clusters: Cluster[]): Cluster | null {
  if (clusters.length === 0) return null;
  return clusters.reduce((best, c) =>
    c.matchCount > best.matchCount ||
    (c.matchCount === best.matchCount && c.endIndex - c.startIndex < best.endIndex - best.startIndex)
      ? c
      : best,
  );
}

export interface LocatedSegment extends Segment {
  id: string;
  text: string;
}

// Own-built replacement for the old Gemini-backed locatePointSegments: finds
// where a covered point is mentioned by locating the densest cluster of its
// own words in the transcript, instead of asking an LLM to read for meaning.
// Same role in the pipeline (protects this span from the render cut-list's
// trimming), same tradeoff as matchCoveredPoints - tighter dependence on the
// point's actual wording, no network call. Keeps the point's id/text
// alongside each segment so callers that need to know *which* point a
// segment belongs to (chaptering) don't have to re-run the matching.
export function locatePointSegmentsDetailed(words: Word[], points: CoveredPoint[]): LocatedSegment[] {
  if (points.length === 0 || words.length === 0) return [];

  const normalizedWords = words.map((w) => normalizeWord(w.word));
  const segments: LocatedSegment[] = [];

  for (const point of points) {
    const pointTokens = tokenize(point.text);
    if (pointTokens.size === 0) continue;

    const matchedIndices: number[] = [];
    normalizedWords.forEach((word, i) => {
      if (word && pointTokens.has(word)) matchedIndices.push(i);
    });

    const cluster = bestCluster(clusterMatches(matchedIndices));
    if (!cluster) continue;

    const startIndex = Math.max(0, cluster.startIndex - PADDING_WORDS);
    const endIndex = Math.min(words.length - 1, cluster.endIndex + PADDING_WORDS);
    segments.push({
      id: point.id,
      text: point.text,
      start: words[startIndex].start,
      end: words[endIndex].end,
    });
  }

  return segments;
}

export function locatePointSegments(words: Word[], points: CoveredPoint[]): Segment[] {
  return locatePointSegmentsDetailed(words, points).map(({ start, end }) => ({ start, end }));
}
