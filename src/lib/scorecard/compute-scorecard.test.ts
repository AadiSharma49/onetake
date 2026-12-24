import { describe, expect, it } from "vitest";
import type { Word } from "@/lib/render/cut-list";
import { computeScorecard } from "./compute-scorecard";

function word(w: string, start: number, end: number): Word {
  return { word: w, start, end };
}

describe("computeScorecard", () => {
  it("computes covered percentage, rounded to the nearest integer", () => {
    const stats = computeScorecard(
      [],
      [{ covered: true }, { covered: true }, { covered: false }],
      60
    );
    expect(stats.pointsCoveredCount).toBe(2);
    expect(stats.pointsTotalCount).toBe(3);
    expect(stats.pointsCoveredPct).toBe(67);
  });

  it("returns 0% covered when there are no points", () => {
    const stats = computeScorecard([], [], 60);
    expect(stats.pointsCoveredPct).toBe(0);
  });

  it("counts filler words from the transcript", () => {
    const words = [
      word("so", 0, 0.3),
      word("um", 0.3, 0.5),
      word("hello", 0.5, 0.9),
      word("like", 0.9, 1.1),
    ];
    const stats = computeScorecard(words, [], 60);
    expect(stats.fillerCount).toBe(2);
  });

  it("derives pacing (words per minute) and duration from the last word's end time", () => {
    // 4 words spoken over 2 seconds -> 120 wpm
    const words = [word("a", 0, 0.4), word("b", 0.4, 0.9), word("c", 0.9, 1.4), word("d", 1.4, 2)];
    const stats = computeScorecard(words, [], 60);
    expect(stats.originalDurationSeconds).toBe(2);
    expect(stats.pacingWpm).toBe(120);
  });

  it("returns zero pacing and duration when there are no words", () => {
    const stats = computeScorecard([], [], 60);
    expect(stats.pacingWpm).toBe(0);
    expect(stats.originalDurationSeconds).toBe(0);
  });

  it("carries the time limit through unchanged", () => {
    const stats = computeScorecard([], [], 180);
    expect(stats.timeLimitSeconds).toBe(180);
  });
});
