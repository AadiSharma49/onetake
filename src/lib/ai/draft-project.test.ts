import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./gemini", () => ({ getGeminiClient: vi.fn() }));

import { getGeminiClient } from "./gemini";
import { draftProject } from "./draft-project";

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

describe("draftProject", () => {
  it("rejects an empty prompt without calling the model", async () => {
    await expect(draftProject("   ")).rejects.toThrow("Describe the video first.");
    expect(getGeminiClient).not.toHaveBeenCalled();
  });

  it("parses a well-formed draft from the model", async () => {
    mockGenerateContent(
      JSON.stringify({
        title: "Founder intro",
        timeLimitMinutes: 1,
        points: ["Who we are", "The problem", "The ask"],
        script: "Hi, I'm the founder.\nHere's the problem.\nHere's the ask.",
      })
    );

    const draft = await draftProject("A 60 second founder intro for investors");

    expect(draft).toEqual({
      title: "Founder intro",
      timeLimitMinutes: 1,
      points: ["Who we are", "The problem", "The ask"],
      script: "Hi, I'm the founder.\nHere's the problem.\nHere's the ask.",
    });
  });

  it("falls back to a 3 minute limit when the model omits it", async () => {
    mockGenerateContent(JSON.stringify({ title: "Demo", points: ["A"], script: "A." }));

    const draft = await draftProject("A product demo");

    expect(draft.timeLimitMinutes).toBe(3);
  });

  it("drops non-string/blank points instead of throwing", async () => {
    mockGenerateContent(
      JSON.stringify({ title: "Demo", timeLimitMinutes: 2, points: ["Real point", "  ", ""], script: "x" })
    );

    const draft = await draftProject("A product demo");

    expect(draft.points).toEqual(["Real point"]);
  });

  it("throws when the model returns no text", async () => {
    mockGenerateContent("");

    await expect(draftProject("A product demo")).rejects.toThrow("didn't return a draft");
  });

  it("throws when the model's response isn't valid JSON", async () => {
    mockGenerateContent("not json");

    await expect(draftProject("A product demo")).rejects.toThrow("wasn't valid");
  });
});
