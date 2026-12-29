import { describe, expect, it } from "vitest";
import { buildDeliveryReport } from "./delivery-report";
import type { Word } from "./cut-list";

describe("buildDeliveryReport", () => {
  it("returns zeros for an empty transcript", () => {
    expect(buildDeliveryReport([], [], 0)).toEqual({
      originalSeconds: 0,
      finalSeconds: 0,
      secondsTrimmed: 0,
      wordsPerMinute: 0,
      fillerWordCount: 0,
      longestPauseSeconds: 0,
    });
  });

  it("computes wpm, filler count, longest pause, and trimmed seconds from the transcript", () => {
    const words: Word[] = [
      { word: "So,", start: 0, end: 0.3 },
      { word: "um,", start: 0.4, end: 0.6 },
      { word: "here's", start: 3.0, end: 3.3 },
      { word: "the", start: 3.4, end: 3.5 },
      { word: "plan.", start: 3.6, end: 4.0 },
    ];
    const report = buildDeliveryReport(words, [{ start: 0, end: 4.0 }], 1.5);

    expect(report.originalSeconds).toBe(4.0);
    expect(report.finalSeconds).toBe(4.0);
    expect(report.secondsTrimmed).toBe(1.5);
    expect(report.fillerWordCount).toBe(1);
    expect(report.longestPauseSeconds).toBeCloseTo(2.4, 5);
    expect(report.wordsPerMinute).toBe(Math.round(5 / (4.0 / 60)));
  });
});
