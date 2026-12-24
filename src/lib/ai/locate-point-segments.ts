import { Type } from "@google/genai";
import { getGeminiClient } from "./gemini";
import type { Segment, Word } from "@/lib/render/cut-list";

export interface CoveredPoint {
  id: string;
  text: string;
}

// Finds the word range in the final transcript that covers each already-
// covered point, so the render cut-list can protect that span from being
// trimmed. Asks for word INDICES rather than timestamps — an LLM reading
// plain text has no reliable sense of time, but indices map directly back
// onto the Groq word array we already have exact start/end seconds for.
export async function locatePointSegments(
  words: Word[],
  points: CoveredPoint[]
): Promise<Segment[]> {
  if (points.length === 0 || words.length === 0) return [];

  const ai = getGeminiClient();
  const indexedTranscript = words.map((w, i) => `${i}:${w.word}`).join(" ");

  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: [
      {
        role: "user",
        parts: [
          {
            text:
              `Transcript, as index:word pairs:\n"""${indexedTranscript}"""\n\n` +
              `Points already confirmed covered somewhere in this transcript:\n` +
              points.map((p) => `- (${p.id}) ${p.text}`).join("\n") +
              `\n\nFor each point, find the word index range (inclusive) of the sentence(s) ` +
              `that address it. Keep ranges as tight as the actual sentence, not the whole transcript.`,
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          segments: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pointId: { type: Type.STRING },
                startWordIndex: { type: Type.INTEGER },
                endWordIndex: { type: Type.INTEGER },
              },
              required: ["pointId", "startWordIndex", "endWordIndex"],
            },
          },
        },
        required: ["segments"],
      },
    },
  });

  const text = response.text;
  if (!text) return [];

  try {
    const parsed = JSON.parse(text) as {
      segments: { pointId: string; startWordIndex: number; endWordIndex: number }[];
    };
    const validIds = new Set(points.map((p) => p.id));
    const lastIndex = words.length - 1;

    return parsed.segments
      .filter((s) => validIds.has(s.pointId))
      .map((s) => {
        const start = Math.max(0, Math.min(s.startWordIndex, lastIndex));
        const end = Math.max(start, Math.min(s.endWordIndex, lastIndex));
        return { start: words[start].start, end: words[end].end };
      });
  } catch {
    return [];
  }
}
