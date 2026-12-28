import { Type } from "@google/genai";
import { getGeminiClient } from "./gemini";

export interface ProjectDraft {
  title: string;
  timeLimitMinutes: number;
  points: string[];
  script: string;
}

const MAX_PROMPT_LENGTH = 2000;

// Turns a one- or two-sentence description of a video into a full starting
// point: a title, a sane time limit, a points checklist, and a line-per-beat
// script. The person can still edit everything before creating the project -
// this just removes the blank-page problem.
export async function draftProject(prompt: string): Promise<ProjectDraft> {
  const trimmed = prompt.trim().slice(0, MAX_PROMPT_LENGTH);
  if (!trimmed) {
    throw new Error("Describe the video first.");
  }

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: [
      {
        role: "user",
        parts: [
          {
            text:
              `Someone wants to record a video with OneTake, a tool that records a person ` +
              `against a checklist of points and a hard time limit, then fits what they say ` +
              `to that limit automatically. They described what they need in one or two ` +
              `sentences:\n"""${trimmed}"""\n\n` +
              `Draft a starting point for their project:\n` +
              `- title: a short project title\n` +
              `- timeLimitMinutes: a realistic limit for this kind of video (usually 0.5-5)\n` +
              `- points: 3-6 short, concrete points the video should cover, in a sensible order\n` +
              `- script: a natural-sounding spoken script that covers every point, one beat/sentence ` +
              `per line, written to actually fit within the time limit at a normal speaking pace`,
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          timeLimitMinutes: { type: Type.NUMBER },
          points: { type: Type.ARRAY, items: { type: Type.STRING } },
          script: { type: Type.STRING },
        },
        required: ["title", "timeLimitMinutes", "points", "script"],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("The assistant didn't return a draft. Try again.");
  }

  let parsed: ProjectDraft;
  try {
    parsed = JSON.parse(text) as ProjectDraft;
  } catch {
    throw new Error("The assistant's response wasn't valid. Try again.");
  }

  return {
    title: String(parsed.title ?? "").trim(),
    timeLimitMinutes: Number(parsed.timeLimitMinutes) || 3,
    points: Array.isArray(parsed.points)
      ? parsed.points.map((p) => String(p).trim()).filter(Boolean)
      : [],
    script: String(parsed.script ?? "").trim(),
  };
}
