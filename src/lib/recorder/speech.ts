import { getMicStream, pickAudioMimeType, stopStream } from "./media";

const CHUNK_MS = 4000;

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  return !!(navigator.mediaDevices && window.MediaRecorder);
}

export interface SpeechController {
  start: () => void;
  stop: () => void;
}

// Streams short mic-audio chunks to our own /api/transcribe route (Groq's
// hosted Whisper) for the on-screen live transcript. Replaced the browser's
// built-in SpeechRecognition: that was Chrome/Edge-only, routinely lagged
// or dropped mid-sentence, and had no Safari support at all.
//
// This captures from its own independent mic stream, separate from the
// MediaRecorder-based audio track that's actually being saved - a
// transcription hiccup here can never affect the saved recording.
export function createSpeechController(params: {
  onFinalText: (text: string) => void;
  onInterimText: (text: string) => void;
}): SpeechController | null {
  if (!isSpeechRecognitionSupported()) return null;

  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let stopped = false;

  async function run() {
    const micStream = await getMicStream();
    if (stopped) {
      stopStream(micStream);
      return;
    }
    stream = micStream;

    const mimeType = pickAudioMimeType();
    const rec = new MediaRecorder(micStream, { mimeType });
    recorder = rec;

    rec.addEventListener("dataavailable", (event) => {
      if (stopped || event.data.size === 0) return;
      params.onInterimText("…");

      const formData = new FormData();
      formData.append("audio", event.data, "chunk.webm");

      fetch("/api/transcribe", { method: "POST", body: formData })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { text?: string } | null) => {
          if (stopped) return;
          params.onInterimText("");
          const text = data?.text?.trim();
          if (text) params.onFinalText(text);
        })
        .catch(() => {
          if (!stopped) params.onInterimText("");
        });
    });

    rec.start(CHUNK_MS);
  }

  return {
    start: () => {
      stopped = false;
      run();
    },
    stop: () => {
      stopped = true;
      recorder?.stop();
      stopStream(stream);
      recorder = null;
      stream = null;
    },
  };
}
