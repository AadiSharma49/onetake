import { describe, expect, it } from "vitest";
import { buildSrtEntries, formatSrt } from "./srt";
import type { Word } from "./cut-list";

describe("buildSrtEntries", () => {
  it("drops words outside the keep ranges and shifts times to the post-cut timeline", () => {
    const words: Word[] = [
      { word: "Hello", start: 0, end: 0.5 },
      { word: "um", start: 0.6, end: 0.9 }, // cut
      { word: "world.", start: 3.0, end: 3.5 },
    ];
    const keepRanges = [
      { start: 0, end: 0.6 },
      { start: 3.0, end: 3.5 },
    ];

    const entries = buildSrtEntries(words, keepRanges);

    expect(entries).toHaveLength(1);
    expect(entries[0].text).toBe("Hello world.");
    // "Hello" stays at 0; "world." originally starts at 3.0, which is the
    // start of the second keep range, so post-cut it lands right after the
    // first range's kept duration (0.6s).
    expect(entries[0].startSeconds).toBe(0);
    expect(entries[0].endSeconds).toBeCloseTo(0.6 + 0.5, 5);
  });

  it("splits into a new line at sentence-ending punctuation", () => {
    const words: Word[] = [
      { word: "Hi.", start: 0, end: 0.4 },
      { word: "Bye.", start: 0.5, end: 0.9 },
    ];
    const entries = buildSrtEntries(words, [{ start: 0, end: 1 }]);
    expect(entries.map((e) => e.text)).toEqual(["Hi.", "Bye."]);
  });

  it("splits after the max line length even without punctuation", () => {
    const words: Word[] = Array.from({ length: 12 }, (_, i) => ({
      word: `w${i}`,
      start: i,
      end: i + 0.5,
    }));
    const entries = buildSrtEntries(words, [{ start: 0, end: 20 }]);
    expect(entries).toHaveLength(2);
    expect(entries[0].text.split(" ")).toHaveLength(10);
    expect(entries[1].text.split(" ")).toHaveLength(2);
  });
});

describe("formatSrt", () => {
  it("formats entries with zero-padded timecodes", () => {
    const srt = formatSrt([{ index: 1, startSeconds: 0, endSeconds: 1.234, text: "Hi." }]);
    expect(srt).toBe("1\n00:00:00,000 --> 00:00:01,234\nHi.\n");
  });
});
