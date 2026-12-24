import { describe, expect, it } from "vitest";
import { buildCutList, findFillers, findPauses, type Word } from "./cut-list";

describe("findFillers", () => {
  it("matches known filler words only, case/punctuation-insensitive", () => {
    const words: Word[] = [
      { word: "So", start: 0, end: 0.2 },
      { word: "Um,", start: 0.3, end: 0.5 },
      { word: "this", start: 0.6, end: 0.8 },
      { word: "like", start: 0.9, end: 1.1 },
      { word: "cool", start: 1.2, end: 1.4 },
    ];
    expect(findFillers(words).map((f) => [f.start, f.end])).toEqual([
      [0.3, 0.5],
      [0.9, 1.1],
    ]);
  });
});

describe("findPauses", () => {
  it("flags gaps over the threshold only", () => {
    const words: Word[] = [
      { word: "Hello", start: 0, end: 0.5 },
      { word: "world", start: 3.0, end: 3.5 },
      { word: "today", start: 3.6, end: 4.0 },
    ];
    expect(findPauses(words, 1.5)).toEqual([{ start: 0.5, end: 3.0 }]);
  });
});

describe("buildCutList", () => {
  it("keeps everything when already under the time limit", () => {
    const words: Word[] = [
      { word: "Hello", start: 0, end: 0.5 },
      { word: "world", start: 0.6, end: 1.0 },
    ];
    const result = buildCutList(words, [], 60);
    expect(result.keepRanges).toEqual([{ start: 0, end: 1.0 }]);
    expect(result.cutSeconds).toBe(0);
  });

  it("removes fillers and pauses first", () => {
    const words: Word[] = [
      { word: "So", start: 0, end: 0.5 },
      { word: "um", start: 0.6, end: 0.9 },
      { word: "this", start: 3.0, end: 3.5 }, // 2.1s pause before this
    ];
    const result = buildCutList(words, [], 10);
    // keeps [0, 0.6) (up to "um"), skips um (0.6-0.9) and the pause (0.9-3.0)
    expect(result.keepRanges).toEqual([
      { start: 0, end: 0.6 },
      { start: 3.0, end: 3.5 },
    ]);
  });

  it("trims from the end when still over the limit after cleanup", () => {
    const words: Word[] = Array.from({ length: 10 }, (_, i) => ({
      word: `word${i}`,
      start: i * 2,
      end: i * 2 + 1,
    }));
    // Timeline runs 0..19, no fillers/pauses here, limit is 10s.
    const result = buildCutList(words, [], 10);
    const kept = result.keepRanges.reduce((sum, r) => sum + (r.end - r.start), 0);
    expect(kept).toBeLessThanOrEqual(10);
    // Trimming came from the end, so time 0 is still kept.
    expect(result.keepRanges[0].start).toBe(0);
  });

  it("never cuts into a protected segment when trimming from the end", () => {
    const words: Word[] = Array.from({ length: 10 }, (_, i) => ({
      word: `word${i}`,
      start: i * 2,
      end: i * 2 + 1,
    }));
    // Protect the very last word (18-19) as covering a required point.
    const protectedSegments = [{ start: 18, end: 19 }];
    const result = buildCutList(words, protectedSegments, 5);

    const overlapsProtected = result.keepRanges.some(
      (r) => r.start < 19 && r.end > 18
    );
    // The protected span itself must survive even though trimming needed
    // to remove far more than the limit would otherwise allow.
    const protectedKept = result.keepRanges.some((r) => r.start <= 18 && r.end >= 19);
    expect(protectedKept).toBe(true);
    expect(overlapsProtected).toBe(true);
  });
});
