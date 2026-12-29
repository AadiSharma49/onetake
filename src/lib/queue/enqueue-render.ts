import { redis } from "./redis";

// Separate list from queue:transcription so the worker can BRPOP both keys
// and tell render jobs from transcription jobs apart by which key fired.
const QUEUE_KEY = "queue:render";

export interface RenderJob {
  renderId: string;
  projectId: string;
  screenRecordingId: string | null;
  cameraRecordingId: string | null;
  micRecordingId: string;
  keepRangesMs: { startMs: number; endMs: number }[];
  highlightKeepRangesMs: { startMs: number; endMs: number }[];
  srt: string;
}

export async function enqueueRender(job: RenderJob): Promise<void> {
  await redis.lpush(QUEUE_KEY, JSON.stringify(job));
}
