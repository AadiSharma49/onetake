import type { Segment, Word } from "./cut-list";

export interface SrtEntry {
  index: number;
  startSeconds: number;
  endSeconds: number;
  text: string;
}

const MAX_WORDS_PER_LINE = 10;

function isKept(word: Word, keepRanges: Segment[]): boolean {
  const midpoint = (word.start + word.end) / 2;
  return keepRanges.some((r) => midpoint >= r.start && midpoint < r.end);
}

// Maps a time in the original (pre-cut) timeline to its position in the
// final (post-cut) timeline, given the keepRanges are sorted and non-overlapping.
function toPostCutTime(originalTime: number, keepRanges: Segment[]): number {
  let shifted = 0;
  for (const range of keepRanges) {
    if (originalTime < range.start) break;
    if (originalTime < range.end) {
      return shifted + (originalTime - range.start);
    }
    shifted += range.end - range.start;
  }
  return shifted;
}

// Builds subtitle lines (already in the post-cut timeline) from the words
// that survive cutting, grouped by sentence punctuation or a max line length.
export function buildSrtEntries(words: Word[], keepRanges: Segment[]): SrtEntry[] {
  const sorted = [...keepRanges].sort((a, b) => a.start - b.start);
  const kept = words.filter((w) => isKept(w, sorted));

  const entries: SrtEntry[] = [];
  let lineWords: Word[] = [];

  function flush() {
    if (lineWords.length === 0) return;
    entries.push({
      index: entries.length + 1,
      startSeconds: toPostCutTime(lineWords[0].start, sorted),
      endSeconds: toPostCutTime(lineWords[lineWords.length - 1].end, sorted),
      text: lineWords.map((w) => w.word).join(" ").trim(),
    });
    lineWords = [];
  }

  for (const word of kept) {
    lineWords.push(word);
    const endsSentence = /[.!?]$/.test(word.word.trim());
    if (endsSentence || lineWords.length >= MAX_WORDS_PER_LINE) {
      flush();
    }
  }
  flush();

  return entries;
}

function formatTimecode(seconds: number): string {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const msRemainder = ms % 1000;
  const pad = (n: number, len: number) => String(n).padStart(len, "0");
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)},${pad(msRemainder, 3)}`;
}

export function formatSrt(entries: SrtEntry[]): string {
  return entries
    .map(
      (e) =>
        `${e.index}\n${formatTimecode(e.startSeconds)} --> ${formatTimecode(e.endSeconds)}\n${e.text}\n`
    )
    .join("\n");
}
