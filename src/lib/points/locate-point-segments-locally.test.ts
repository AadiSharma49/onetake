import { describe, expect, it } from "vitest";
import type { Word } from "@/lib/render/cut-list";
import { locatePointSegments } from "./locate-point-segments-locally";

const words: Word[] = [
  { word: "So", start: 0, end: 0.2 },
  { word: "first,", start: 0.3, end: 0.6 },
  { word: "useEffect", start: 0.7, end: 1.1 },
  { word: "runs", start: 1.2, end: 1.4 },
  { word: "after", start: 1.5, end: 1.7 },
  { word: "render.", start: 1.8, end: 2.1 },
  { word: "Anyway,", start: 2.2, end: 2.5 },
  { word: "let's", start: 2.6, end: 2.8 },
  { word: "talk", start: 2.9, end: 3.1 },
  { word: "pricing.", start: 3.2, end: 3.5 },
];

describe("locatePointSegments", () => {
  it("returns no segments when there are no points or words", () => {
    expect(locatePointSegments(words, [])).toEqual([]);
    expect(locatePointSegments([], [{ id: "p1", text: "intro" }])).toEqual([]);
  });

  it("finds the tightest word cluster matching a point's own words", () => {
    const result = locatePointSegments(words, [
      { id: "p1", text: "useEffect runs after render" },
    ]);

    // Matched cluster is indices 2-5 ("useEffect runs after render"),
    // padded 2 words each side and clamped to the array bounds.
    expect(result).toEqual([{ start: words[0].start, end: words[7].end }]);
  });

  it("ignores points with no matching words at all", () => {
    const result = locatePointSegments(words, [{ id: "p1", text: "nonexistent words here" }]);
    expect(result).toEqual([]);
  });

  it("picks the denser cluster when a point's words appear in two separated spots", () => {
    const scattered: Word[] = [
      { word: "pricing", start: 0, end: 0.3 },
      ...Array.from({ length: 20 }, (_, i) => ({
        word: "filler",
        start: 1 + i * 0.2,
        end: 1.1 + i * 0.2,
      })),
      { word: "our", start: 5.1, end: 5.3 },
      { word: "pricing", start: 5.4, end: 5.6 },
      { word: "is", start: 5.7, end: 5.8 },
      { word: "simple", start: 5.9, end: 6.1 },
    ];

    const result = locatePointSegments(scattered, [
      { id: "p1", text: "our pricing is simple" },
    ]);

    expect(result).toHaveLength(1);
    // Should land on the dense 4-word cluster at the end, not the single
    // isolated "pricing" mention at the start.
    expect(result[0].start).toBeGreaterThan(3);
  });

  it("locates each point independently", () => {
    const result = locatePointSegments(words, [
      { id: "p1", text: "useEffect runs after render" },
      { id: "p2", text: "talk pricing" },
    ]);

    expect(result).toHaveLength(2);
  });
});
