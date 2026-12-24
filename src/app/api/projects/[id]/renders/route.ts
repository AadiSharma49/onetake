import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { buildCutList, type Word } from "@/lib/render/cut-list";
import { buildSrtEntries, formatSrt } from "@/lib/render/srt";
import { locatePointSegments } from "@/lib/ai/locate-point-segments";
import { enqueueRender } from "@/lib/queue/enqueue-render";

// Groq's verbose_json (timestamp_granularities=["word"]) puts word timings
// in a top-level "words" array - see worker/transcribe.py.
function extractWords(transcriptJson: unknown): Word[] {
  if (
    transcriptJson &&
    typeof transcriptJson === "object" &&
    Array.isArray((transcriptJson as { words?: unknown }).words)
  ) {
    return (transcriptJson as { words: Word[] }).words;
  }
  return [];
}

// Kicks off a v1 render: trims to the project's time limit while protecting
// sentences that cover a required point, and queues the ffmpeg job.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: projectId } = await params;
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { points: true, recordings: { orderBy: { createdAt: "desc" } } },
  });
  if (!project || project.userId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const micRecording = project.recordings.find((r) => r.kind === "MIC" && r.status === "READY");
  const screenRecording = project.recordings.find((r) => r.kind === "SCREEN" && r.status === "READY");
  const cameraRecording = project.recordings.find((r) => r.kind === "CAMERA" && r.status === "READY");

  if (!micRecording || micRecording.transcriptStatus !== "READY" || !micRecording.transcriptJson) {
    return NextResponse.json({ error: "Mic transcript isn't ready yet" }, { status: 400 });
  }
  if (!screenRecording && !cameraRecording) {
    return NextResponse.json({ error: "No screen or camera recording to render" }, { status: 400 });
  }

  const words = extractWords(micRecording.transcriptJson);
  if (words.length === 0) {
    return NextResponse.json({ error: "Transcript has no word timestamps" }, { status: 400 });
  }

  const coveredPoints = project.points
    .filter((p) => p.covered)
    .map((p) => ({ id: p.id, text: p.text }));
  const protectedSegments = await locatePointSegments(words, coveredPoints);

  const { keepRanges } = buildCutList(words, protectedSegments, project.timeLimitSeconds);
  const srt = formatSrt(buildSrtEntries(words, keepRanges));

  const render = await prisma.render.create({
    data: { projectId, status: "QUEUED" },
  });

  await enqueueRender({
    renderId: render.id,
    projectId,
    screenRecordingId: screenRecording?.id ?? null,
    cameraRecordingId: cameraRecording?.id ?? null,
    micRecordingId: micRecording.id,
    keepRangesMs: keepRanges.map((r) => ({
      startMs: Math.round(r.start * 1000),
      endMs: Math.round(r.end * 1000),
    })),
    srt,
  });

  return NextResponse.json({ renderId: render.id });
}
