import type { Word } from "@/lib/render/cut-list";

// Groq's verbose_json (timestamp_granularities=["word"]) puts word timings
// in a top-level "words" array - see worker/transcribe.py.
export function extractWords(transcriptJson: unknown): Word[] {
  if (
    transcriptJson &&
    typeof transcriptJson === "object" &&
    Array.isArray((transcriptJson as { words?: unknown }).words)
  ) {
    return (transcriptJson as { words: Word[] }).words;
  }
  return [];
}
