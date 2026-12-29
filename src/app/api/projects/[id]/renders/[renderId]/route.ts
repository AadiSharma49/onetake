import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";
import { recordingsFiles } from "@/lib/storage/files";

// outputUrl/srtUrl in the DB are S3 object keys, not URLs - signed on read
// so they always have a fresh, short-lived expiry rather than a stored link
// that could go stale.
const DOWNLOAD_URL_EXPIRES_IN = 3600;

// Polled by the UI while a render is QUEUED/PROCESSING.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; renderId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: projectId, renderId } = await params;
  const render = await prisma.render.findUnique({
    where: { id: renderId },
    include: { project: true },
  });
  if (!render || render.projectId !== projectId || render.project.userId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [outputUrl, srtUrl, highlightUrl] = await Promise.all([
    render.outputUrl
      ? recordingsFiles.url(render.outputUrl, { expiresIn: DOWNLOAD_URL_EXPIRES_IN })
      : null,
    render.srtUrl
      ? recordingsFiles.url(render.srtUrl, { expiresIn: DOWNLOAD_URL_EXPIRES_IN })
      : null,
    render.highlightUrl
      ? recordingsFiles.url(render.highlightUrl, { expiresIn: DOWNLOAD_URL_EXPIRES_IN })
      : null,
  ]);

  return NextResponse.json({
    status: render.status,
    outputUrl,
    srtUrl,
    highlightUrl,
    deliveryReport: render.deliveryReport,
    chapters: render.chapters,
  });
}
