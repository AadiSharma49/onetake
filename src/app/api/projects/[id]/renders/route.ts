import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { buildSrtEntries, formatSrt } from "@/lib/render/srt";
import { computeRenderPlan, loadRenderInputs, parseVetoedRanges } from "@/lib/render/render-plan";
import { enqueueRender } from "@/lib/queue/enqueue-render";

// Kicks off a v1 render: trims to the project's time limit while protecting
// sentences that cover a required point (plus anything the user vetoed
// from the cut-list preview), and queues the ffmpeg job.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: projectId } = await params;
  const inputs = await loadRenderInputs(projectId, user.id);
  if ("error" in inputs) {
    return NextResponse.json({ error: inputs.error }, { status: inputs.status });
  }
  const { project, micRecording, screenRecording, cameraRecording, words, locatedPoints } = inputs;

  const body = await request.json().catch(() => ({}));
  const vetoedRanges = parseVetoedRanges(body);

  const { cutList, report, chapters, highlightRanges } = computeRenderPlan(
    words,
    locatedPoints,
    vetoedRanges,
    project.timeLimitSeconds
  );
  const srt = formatSrt(buildSrtEntries(words, cutList.keepRanges));

  const render = await prisma.render.create({
    data: {
      projectId,
      status: "QUEUED",
      deliveryReport: report as unknown as Prisma.InputJsonValue,
      chapters: chapters as unknown as Prisma.InputJsonValue,
    },
  });

  await enqueueRender({
    renderId: render.id,
    projectId,
    screenRecordingId: screenRecording?.id ?? null,
    cameraRecordingId: cameraRecording?.id ?? null,
    micRecordingId: micRecording.id,
    keepRangesMs: cutList.keepRanges.map((r) => ({
      startMs: Math.round(r.start * 1000),
      endMs: Math.round(r.end * 1000),
    })),
    highlightKeepRangesMs: highlightRanges.map((r) => ({
      startMs: Math.round(r.start * 1000),
      endMs: Math.round(r.end * 1000),
    })),
    srt,
  });

  return NextResponse.json({ renderId: render.id });
}
