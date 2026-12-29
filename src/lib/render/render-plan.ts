import { prisma } from "@/lib/db/prisma";
import { buildCutList, type Segment } from "@/lib/render/cut-list";
import { buildDeliveryReport } from "@/lib/render/delivery-report";
import { buildChapters } from "@/lib/render/chapters";
import { buildHighlightReel } from "@/lib/render/highlight-reel";
import { locatePointSegmentsDetailed, type LocatedSegment } from "@/lib/points/locate-point-segments-locally";
import { extractWords } from "@/lib/transcript/extract-words";

// Shared by both POST /renders (actually render) and POST /renders/preview
// (review the cut list first) - same inputs, same cut-list/report/chapters
// math, so a reviewed preview and the render it leads to can never disagree.
export async function loadRenderInputs(projectId: string, userId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { points: true, recordings: { orderBy: { createdAt: "desc" } } },
  });
  if (!project || project.userId !== userId) {
    return { error: "Not found", status: 404 as const };
  }

  const micRecording = project.recordings.find((r) => r.kind === "MIC" && r.status === "READY");
  const screenRecording = project.recordings.find((r) => r.kind === "SCREEN" && r.status === "READY");
  const cameraRecording = project.recordings.find((r) => r.kind === "CAMERA" && r.status === "READY");

  if (!micRecording || micRecording.transcriptStatus !== "READY" || !micRecording.transcriptJson) {
    return { error: "Mic transcript isn't ready yet", status: 400 as const };
  }
  if (!screenRecording && !cameraRecording) {
    return { error: "No screen or camera recording to render", status: 400 as const };
  }

  const words = extractWords(micRecording.transcriptJson);
  if (words.length === 0) {
    return { error: "Transcript has no word timestamps", status: 400 as const };
  }

  const coveredPoints = project.points
    .filter((p) => p.covered)
    .map((p) => ({ id: p.id, text: p.text }));
  const locatedPoints = locatePointSegmentsDetailed(words, coveredPoints);

  return { project, micRecording, screenRecording, cameraRecording, words, locatedPoints };
}

export function parseVetoedRanges(body: unknown): Segment[] {
  const ranges = (body as { vetoedRanges?: unknown } | null)?.vetoedRanges;
  if (!Array.isArray(ranges)) return [];
  return ranges
    .filter(
      (r): r is Segment =>
        typeof r === "object" &&
        r !== null &&
        typeof (r as Segment).start === "number" &&
        typeof (r as Segment).end === "number"
    )
    .map((r) => ({ start: r.start, end: r.end }));
}

// Builds the cut list, delivery report, and chapters for a given set of
// user-vetoed ranges (segments the cut-list algorithm wanted to trim for
// time, but the user chose to keep instead) - those are simply added to
// the protected set, so the algorithm trims an equivalent amount of time
// from elsewhere instead of silently blowing the time limit.
export function computeRenderPlan(
  words: ReturnType<typeof extractWords>,
  locatedPoints: LocatedSegment[],
  vetoedRanges: Segment[],
  timeLimitSeconds: number
) {
  const protectedSegments: Segment[] = [...locatedPoints, ...vetoedRanges];
  const cutList = buildCutList(words, protectedSegments, timeLimitSeconds);
  const report = buildDeliveryReport(words, cutList.keepRanges, cutList.cutSeconds);
  const chapters = buildChapters(
    locatedPoints.map((p) => ({ label: p.text, start: p.start })),
    cutList.keepRanges
  );
  const highlightRanges = buildHighlightReel(locatedPoints, cutList.keepRanges);
  return { cutList, report, chapters, highlightRanges };
}
