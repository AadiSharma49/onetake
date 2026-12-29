import type { Segment } from "./cut-list";

export interface ChapterSource {
  label: string;
  start: number;
}

export interface Chapter {
  label: string;
  atSeconds: number;
}

// The final video is the concatenation of keepRanges, in order - cut
// ranges simply don't exist in the output. So a timestamp from the
// original (pre-cut) transcript maps to "the duration of every keepRange
// before this one, plus how far into this keepRange it falls." Returns
// null if the time falls inside a cut range instead of a kept one -
// shouldn't happen for a covered point's own segment, since buildCutList
// never cuts a protected range, but a defensive check costs nothing.
export function mapToFinalTimeline(time: number, keepRanges: Segment[]): number | null {
  let offset = 0;
  for (const range of keepRanges) {
    if (time >= range.start && time <= range.end) {
      return offset + (time - range.start);
    }
    offset += range.end - range.start;
  }
  return null;
}

// Own-built chaptering: reuses the same point-segment locations already
// computed to protect those spans from the cut list (no new matching
// pass, no AI call), just remapped onto the final, trimmed timeline and
// sorted into chapter order.
export function buildChapters(sources: ChapterSource[], keepRanges: Segment[]): Chapter[] {
  const chapters: Chapter[] = [];
  for (const source of sources) {
    const atSeconds = mapToFinalTimeline(source.start, keepRanges);
    if (atSeconds === null) continue;
    chapters.push({ label: source.label, atSeconds });
  }
  return chapters.sort((a, b) => a.atSeconds - b.atSeconds);
}
