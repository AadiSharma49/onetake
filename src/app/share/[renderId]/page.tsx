import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { recordingsFiles } from "@/lib/storage/files";
import { SharePlayer } from "./share-player";
import type { Chapter } from "@/lib/render/chapters";
import type { DeliveryReport } from "@/lib/render/delivery-report";

const DOWNLOAD_URL_EXPIRES_IN = 3600;

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

// Public, unauthenticated by design - this is the link people share. Only
// exposes the project title and the finished output, never project
// ownership, points, or raw recordings.
export default async function SharedRenderPage({
  params,
}: {
  params: Promise<{ renderId: string }>;
}) {
  const { renderId } = await params;
  const render = await prisma.render.findUnique({
    where: { id: renderId },
    include: { project: { select: { title: true } } },
  });

  if (!render || render.status !== "DONE" || !render.outputUrl) {
    notFound();
  }

  const [outputUrl, srtUrl, highlightUrl] = await Promise.all([
    recordingsFiles.url(render.outputUrl, { expiresIn: DOWNLOAD_URL_EXPIRES_IN }),
    render.srtUrl
      ? recordingsFiles.url(render.srtUrl, { expiresIn: DOWNLOAD_URL_EXPIRES_IN })
      : null,
    render.highlightUrl
      ? recordingsFiles.url(render.highlightUrl, { expiresIn: DOWNLOAD_URL_EXPIRES_IN })
      : null,
  ]);

  const chapters = (render.chapters as Chapter[] | null) ?? [];
  const report = render.deliveryReport as DeliveryReport | null;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-6 py-16">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Shared via OneTake
        </span>
        <h1 className="text-xl font-semibold text-black dark:text-zinc-50">{render.project.title}</h1>
      </div>

      <SharePlayer outputUrl={outputUrl} srtUrl={srtUrl} chapters={chapters} />

      <div className="flex flex-wrap gap-4 text-sm">
        <a href={outputUrl} download className="text-accent underline">
          Download video
        </a>
        {srtUrl && (
          <a href={srtUrl} download className="text-accent underline">
            Download subtitles
          </a>
        )}
        <a href={`/share/${render.id}/scorecard`} className="text-accent underline">
          View scorecard
        </a>
      </div>

      {report && (
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-black/[.08] bg-white/60 p-4 text-sm shadow-sm dark:border-white/[.12] dark:bg-white/[0.03] sm:grid-cols-4">
          <div>
            <div className="text-xs text-zinc-500">Pace</div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">{report.wordsPerMinute} wpm</div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">Filler words</div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">{report.fillerWordCount}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">Longest pause</div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">
              {report.longestPauseSeconds.toFixed(1)}s
            </div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">Trimmed</div>
            <div className="font-medium text-zinc-700 dark:text-zinc-300">
              {formatTime(report.secondsTrimmed)}
            </div>
          </div>
        </div>
      )}

      {highlightUrl && (
        <div className="flex flex-col gap-2 rounded-2xl border border-black/[.08] bg-white/60 p-4 shadow-sm dark:border-white/[.12] dark:bg-white/[0.03]">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Highlight reel</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">The short version</span>
          </div>
          <video
            controls
            src={highlightUrl}
            className="w-full rounded-xl border border-black/[.08] dark:border-white/[.12]"
          />
          <a href={highlightUrl} download className="self-start text-sm text-accent underline">
            Download highlight reel
          </a>
        </div>
      )}
    </main>
  );
}
