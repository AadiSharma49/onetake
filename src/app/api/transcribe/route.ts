import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";

// Transcribes one short audio chunk for the on-screen live transcript via
// Groq's hosted Whisper. Kept server-side so GROQ_API_KEY is never exposed
// to the client - the recorder's chunked-speech controller posts here once
// per chunk instead of calling Groq directly.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Transcription isn't configured." }, { status: 503 });
  }

  const incoming = await request.formData();
  const audio = incoming.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return NextResponse.json({ error: "Missing audio chunk" }, { status: 400 });
  }

  const groqForm = new FormData();
  groqForm.append("file", audio, "chunk.webm");
  groqForm.append("model", "whisper-large-v3-turbo");
  groqForm.append("response_format", "json");
  groqForm.append("language", "en");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: groqForm,
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Transcription failed" }, { status: 502 });
  }

  const data = (await res.json()) as { text?: string };
  return NextResponse.json({ text: data.text ?? "" });
}
