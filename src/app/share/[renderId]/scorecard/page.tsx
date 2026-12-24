import { notFound } from "next/navigation";
import { loadScorecard } from "@/lib/scorecard/load-scorecard";
import { CopyScorecardLink } from "@/components/scorecard/copy-scorecard-link";

// Public, unauthenticated by design - same model as /share/[renderId]. Only
// exposes the project title and derived stats, never ownership or raw
// recordings.
export const instant = false;

export default async function ScorecardPage({
  params,
}: {
  params: Promise<{ renderId: string }>;
}) {
  const { renderId } = await params;
  const data = await loadScorecard(renderId);
  if (!data) notFound();

  const { projectTitle, stats } = data;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-6 py-16">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-accent">
          OneTake scorecard
        </p>
        <h1 className="mt-1 text-xl font-semibold text-black dark:text-zinc-50">
          {projectTitle}
        </h1>
      </div>

      <img
        src={`/share/${renderId}/scorecard/opengraph-image`}
        alt="Scorecard summary"
        className="w-full rounded-2xl border border-black/[.08] dark:border-white/[.145]"
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat
          label="Points covered"
          value={`${stats.pointsCoveredPct}%`}
          sub={`${stats.pointsCoveredCount}/${stats.pointsTotalCount}`}
        />
        <Stat label="Fillers cut" value={String(stats.fillerCount)} />
        <Stat label="Pacing" value={String(stats.pacingWpm)} sub="words/min" />
        <Stat
          label="Fit to limit"
          value={formatDuration(stats.timeLimitSeconds)}
          sub={`from ${formatDuration(stats.originalDurationSeconds)}`}
        />
      </div>

      <CopyScorecardLink renderId={renderId} />
    </main>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]">
      <p className="text-2xl font-semibold text-black dark:text-zinc-50">{value}</p>
      <p className="mt-1 text-xs text-zinc-500">{label}</p>
      {sub && <p className="text-[11px] text-zinc-400">{sub}</p>}
    </div>
  );
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
