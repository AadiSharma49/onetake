import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { recordingsFiles } from "@/lib/storage/files";

const DOWNLOAD_URL_EXPIRES_IN = 3600;

// Public, unauthenticated by design - this is the link people share. Only
// exposes the project title and the finished output, never project
// ownership, points, or raw recordings.
export const instant = false;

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

  const [outputUrl, srtUrl] = await Promise.all([
    recordingsFiles.url(render.outputUrl, { expiresIn: DOWNLOAD_URL_EXPIRES_IN }),
    render.srtUrl
      ? recordingsFiles.url(render.srtUrl, { expiresIn: DOWNLOAD_URL_EXPIRES_IN })
      : null,
  ]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-6 py-16">
      <h1 className="text-xl font-semibold text-black dark:text-zinc-50">{render.project.title}</h1>
      <video
        controls
        src={outputUrl}
        className="w-full rounded-2xl border border-black/[.08] dark:border-white/[.145]"
      >
        {srtUrl && <track kind="subtitles" src={srtUrl} default />}
      </video>
      <div className="flex gap-4 text-sm">
        <a href={outputUrl} download className="text-accent underline">
          Download video
        </a>
        {srtUrl && (
          <a href={srtUrl} download className="text-accent underline">
            Download subtitles
          </a>
        )}
      </div>
    </main>
  );
}
