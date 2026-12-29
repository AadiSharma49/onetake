import { describe, expect, it } from "vitest";
import { buildChapters, mapToFinalTimeline } from "./chapters";

describe("mapToFinalTimeline", () => {
  it("maps a time inside the first kept range to itself", () => {
    expect(mapToFinalTimeline(5, [{ start: 0, end: 10 }])).toBe(5);
  });

  it("offsets by the duration of earlier kept ranges", () => {
    // Kept: [0,10) and [20,30) - a cut removed [10,20). A point at t=25
    // should land at 15 in the final video (10 kept seconds + 5 in).
    const keepRanges = [
      { start: 0, end: 10 },
      { start: 20, end: 30 },
    ];
    expect(mapToFinalTimeline(25, keepRanges)).toBe(15);
  });

  it("returns null when the time falls inside a cut gap", () => {
    const keepRanges = [
      { start: 0, end: 10 },
      { start: 20, end: 30 },
    ];
    expect(mapToFinalTimeline(15, keepRanges)).toBeNull();
  });
});

describe("buildChapters", () => {
  it("remaps each source onto the final timeline and sorts by position", () => {
    const keepRanges = [
      { start: 0, end: 10 },
      { start: 20, end: 30 },
    ];
    const chapters = buildChapters(
      [
        { label: "The ask", start: 25 },
        { label: "The problem", start: 2 },
      ],
      keepRanges
    );

    expect(chapters).toEqual([
      { label: "The problem", atSeconds: 2 },
      { label: "The ask", atSeconds: 15 },
    ]);
  });

  it("drops a source whose time falls inside a cut range", () => {
    const keepRanges = [{ start: 0, end: 10 }];
    const chapters = buildChapters([{ label: "Cut content", start: 50 }], keepRanges);
    expect(chapters).toEqual([]);
  });
});
