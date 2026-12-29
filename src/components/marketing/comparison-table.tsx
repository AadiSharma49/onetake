const ROWS: { feature: string; onetake: string; others: string }[] = [
  {
    feature: "Guarantees a time limit",
    onetake: "Fits your points to the limit automatically",
    others: "You trim manually, or it just gets rejected",
  },
  {
    feature: "Tracks required talking points",
    onetake: "Live tracker ticks points off as you say them",
    others: "No concept of \u201crequired points\u201d at all",
  },
  {
    feature: "Missed a point mid-recording",
    onetake: "Record just that part, it splices it in",
    others: "Start the whole take over",
  },
  {
    feature: "Point & script matching",
    onetake: "Runs on-device \u2014 no transcript sent to a third-party AI",
    others: "Either no concept of this, or calls an external AI every time",
  },
  {
    feature: "Script + teleprompter",
    onetake: "Full script panel, plus a next-line cue only when you pause",
    others: "Either no teleprompter, or always-on text overlay",
  },
  {
    feature: "Reviewing the cut",
    onetake: "See the exact trims before rendering, and override any of them",
    others: "Render first, find out what got cut after the fact",
  },
  {
    feature: "Delivery feedback",
    onetake: "Pace, filler words, and pauses, included with every render",
    others: "Not offered, or a separate paid analytics add-on",
  },
  {
    feature: "Highlight reel",
    onetake: "Short reel from your best-covered points, built automatically",
    others: "Manual re-editing, or not offered at all",
  },
  {
    feature: "Built for",
    onetake: "Application videos, pitches, updates with hard limits",
    others: "General screen recording / long-form editing",
  },
];

const COMPETITORS = "Loom, Riverside, and Descript";

export function ComparisonTable() {
  return (
    <div className="mt-12 overflow-x-auto rounded-2xl border border-black/[.08] dark:border-white/[.145]">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-black/[.08] dark:border-white/[.145]">
            <th className="px-5 py-4 font-medium text-zinc-500 dark:text-zinc-500">
              vs. {COMPETITORS}
            </th>
            <th className="bg-accent/5 px-5 py-4 font-semibold text-accent">OneTake</th>
            <th className="px-5 py-4 font-medium text-zinc-500 dark:text-zinc-500">
              Most other tools
            </th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.feature} className="border-b border-black/[.08] last:border-0 dark:border-white/[.145]">
              <td className="px-5 py-4 font-medium text-black dark:text-zinc-50">{row.feature}</td>
              <td className="bg-accent/5 px-5 py-4 text-zinc-700 dark:text-zinc-300">{row.onetake}</td>
              <td className="px-5 py-4 text-zinc-500 dark:text-zinc-500">{row.others}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
