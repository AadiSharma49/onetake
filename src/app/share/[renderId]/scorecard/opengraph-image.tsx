import { ImageResponse } from "next/og";
import { loadScorecard } from "@/lib/scorecard/load-scorecard";

export const alt = "OneTake scorecard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Doubles as the LinkedIn/social unfurl image for the scorecard share link
// and as the downloadable image on the scorecard page itself.
export default async function Image({
  params,
}: {
  params: Promise<{ renderId: string }>;
}) {
  const { renderId } = await params;
  const data = await loadScorecard(renderId);

  const projectTitle = data?.projectTitle ?? "OneTake";
  const stats = data?.stats ?? {
    pointsCoveredPct: 0,
    pointsCoveredCount: 0,
    pointsTotalCount: 0,
    fillerCount: 0,
    pacingWpm: 0,
    originalDurationSeconds: 0,
    timeLimitSeconds: 0,
  };

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#ffffff",
          padding: "64px",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 20,
              color: "#e8362b",
              fontWeight: 600,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            OneTake scorecard
          </div>
          <div style={{ display: "flex", fontSize: 48, color: "#171717", fontWeight: 700, marginTop: 12 }}>
            {projectTitle}
          </div>
        </div>
        <div style={{ display: "flex", gap: 56 }}>
          <StatBlock value={`${stats.pointsCoveredPct}%`} label="points covered" />
          <StatBlock value={String(stats.fillerCount)} label="fillers cut" />
          <StatBlock value={`${stats.pacingWpm} wpm`} label="pacing" />
          <StatBlock value={formatDuration(stats.timeLimitSeconds)} label="fit to limit" />
        </div>
      </div>
    ),
    { ...size }
  );
}

function StatBlock({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontSize: 56, color: "#171717", fontWeight: 700 }}>{value}</div>
      <div style={{ display: "flex", fontSize: 20, color: "#737373" }}>{label}</div>
    </div>
  );
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
