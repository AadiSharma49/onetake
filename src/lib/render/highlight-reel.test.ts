import { describe, expect, it } from "vitest";
import { buildHighlightReel } from "./highlight-reel";

describe("buildHighlightReel", () => {
  it("returns nothing when there are no covered points", () => {
    expect(buildHighlightReel([], [{ start: 0, end: 100 }])).toEqual([]);
  });

  it("returns nothing when the final video is already short", () => {
    const points = [{ id: "p1", text: "point one", start: 1, end: 3 }];
    expect(buildHighlightReel(points, [{ start: 0, end: 30 }], 45)).toEqual([]);
  });

  it("picks padded point segments in order, capped at maxSeconds", () => {
    const points = [
      { id: "p1", text: "point one", start: 10, end: 15 },
      { id: "p2", text: "point two", start: 40, end: 45 },
      { id: "p3", text: "point three", start: 80, end: 85 },
    ];
    const keepRanges = [{ start: 0, end: 100 }];
    const highlight = buildHighlightReel(points, keepRanges, 12);

    const total = highlight.reduce((sum, r) => sum + (r.end - r.start), 0);
    expect(total).toBeLessThanOrEqual(12);
    expect(highlight[0].start).toBeLessThan(highlight[1]?.start ?? Infinity);
  });

  it("drops a point segment that was entirely cut from the final video", () => {
    const points = [
      { id: "p1", text: "point one", start: 10, end: 15 },
      { id: "p2", text: "point two", start: 40, end: 45 },
    ];
    // Only the first point's time survived the cut.
    const keepRanges = [{ start: 0, end: 20 }];
    const highlight = buildHighlightReel(points, keepRanges, 2);

    expect(highlight.length).toBe(1);
    expect(highlight[0].start).toBeCloseTo(9.7, 1);
  });

  it("still produces a truncated highlight when the first point alone exceeds the cap", () => {
    const points = [{ id: "p1", text: "a long point", start: 0, end: 60 }];
    const keepRanges = [{ start: 0, end: 100 }];
    const highlight = buildHighlightReel(points, keepRanges, 10);

    expect(highlight.length).toBe(1);
    const duration = highlight[0].end - highlight[0].start;
    expect(duration).toBeCloseTo(10, 1);
  });
});
