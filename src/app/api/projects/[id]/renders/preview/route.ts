import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { computeRenderPlan, loadRenderInputs, parseVetoedRanges } from "@/lib/render/render-plan";

// Read-only: computes (but never persists or enqueues) the cut list,
// delivery report, and chapters for the current transcript - what the
// "Create video" button would do, shown ahead of time so the user can
// review what the auto-fit algorithm decided to cut and veto any of it
// before committing to a render.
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
  const { project, words, locatedPoints } = inputs;

  const body = await request.json().catch(() => ({}));
  const vetoedRanges = parseVetoedRanges(body);

  const { cutList, report, chapters } = computeRenderPlan(
    words,
    locatedPoints,
    vetoedRanges,
    project.timeLimitSeconds
  );

  // trimmedRanges come back with the words actually in them, so the UI can
  // show *what* is being cut, not just a time range.
  const trimmedRangesWithText = cutList.trimmedRanges.map((range) => ({
    start: range.start,
    end: range.end,
    text: words
      .filter((w) => w.start >= range.start && w.end <= range.end)
      .map((w) => w.word)
      .join(" "),
  }));

  return NextResponse.json({
    timeLimitSeconds: project.timeLimitSeconds,
    finalSeconds: report.finalSeconds,
    trimmedRanges: trimmedRangesWithText,
    report,
    chapters,
  });
}
