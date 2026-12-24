import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Word } from "@/lib/render/cut-list";

vi.mock("./gemini", () => ({ getGeminiClient: vi.fn() }));

import { getGeminiClient } from "./gemini";
import { locatePointSegments } from "./locate-point-segments";

const words: Word[] = [
  { word: "So", start: 0, end: 0.2 },
  { word: "first,", start: 0.3, end: 0.6 },
  { word: "useEffect", start: 0.7, end: 1.1 },
  { word: "runs", start: 1.2, end: 1.4 },
  { word: "after", start: 1.5, end: 1.7 },
  { word: "render.", start: 1.8, end: 2.1 },
];

function mockGenerateContent(text: string) {
  const generateContent = vi.fn().mockResolvedValue({ text });
  vi.mocked(getGeminiClient).mockReturnValue({
    models: { generateContent },
  } as never);
  return generateContent;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("locatePointSegments", () => {
  it("returns no segments when there are no points or words", async () => {
    expect(await locatePointSegments(words, [])).toEqual([]);
    expect(await locatePointSegments([], [{ id: "p1", text: "intro" }])).toEqual([]);
  });

  it("maps a model's word-index range back to real timestamps", async () => {
    mockGenerateContent(
      JSON.stringify({
        segments: [{ pointId: "p1", startWordIndex: 2, endWordIndex: 5 }],
      })
    );

    const result = await locatePointSegments(words, [
      { id: "p1", text: "explain useEffect timing" },
    ]);

    expect(result).toEqual([{ start: 0.7, end: 2.1 }]);
  });

  it("drops segments for point ids the caller didn't ask about", async () => {
    mockGenerateContent(
      JSON.stringify({
        segments: [{ pointId: "unknown", startWordIndex: 0, endWordIndex: 1 }],
      })
    );

    const result = await locatePointSegments(words, [{ id: "p1", text: "intro" }]);
    expect(result).toEqual([]);
  });

  it("clamps out-of-range indices instead of throwing", async () => {
    mockGenerateContent(
      JSON.stringify({
        segments: [{ pointId: "p1", startWordIndex: -3, endWordIndex: 999 }],
      })
    );

    const result = await locatePointSegments(words, [{ id: "p1", text: "intro" }]);
    expect(result).toEqual([{ start: 0, end: 2.1 }]);
  });

  it("returns an empty list when the model response isn't valid JSON", async () => {
    mockGenerateContent("not json");
    const result = await locatePointSegments(words, [{ id: "p1", text: "intro" }]);
    expect(result).toEqual([]);
  });
});
