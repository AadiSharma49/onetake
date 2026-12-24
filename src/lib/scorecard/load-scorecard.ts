import { prisma } from "@/lib/db/prisma";
import { extractWords } from "@/lib/transcript/extract-words";
import { computeScorecard, type ScorecardStats } from "@/lib/scorecard/compute-scorecard";

export interface ScorecardData {
  projectTitle: string;
  stats: ScorecardStats;
}

// Loads everything needed for a finished render's public scorecard. Returns
// null if the render doesn't exist, hasn't finished, or has no mic
// transcript to compute stats from - callers should 404 in that case.
export async function loadScorecard(renderId: string): Promise<ScorecardData | null> {
  const render = await prisma.render.findUnique({
    where: { id: renderId },
    include: {
      project: {
        select: {
          title: true,
          timeLimitSeconds: true,
          points: { select: { covered: true } },
          recordings: {
            where: { kind: "MIC", status: "READY" },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { transcriptJson: true, transcriptStatus: true },
          },
        },
      },
    },
  });

  if (!render || render.status !== "DONE") return null;

  const micRecording = render.project.recordings[0];
  if (!micRecording || micRecording.transcriptStatus !== "READY" || !micRecording.transcriptJson) {
    return null;
  }

  const words = extractWords(micRecording.transcriptJson);
  const stats = computeScorecard(words, render.project.points, render.project.timeLimitSeconds);

  return { projectTitle: render.project.title, stats };
}
