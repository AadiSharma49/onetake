"use client";

import { useEffect, useMemo, useState } from "react";
import { matchScriptProgress } from "./match-script";

const PAUSE_THRESHOLD_MS = 3500;
const POLL_INTERVAL_MS = 400;

// Cues the next script line on screen when the speaker pauses mid-recording.
// Purely a recording-time aid - it reads the live transcript already
// running for the points tracker, so it costs nothing extra to wire up.
// Never touches the recorded tracks: it only renders into this page, and
// stays off the captured video the same way the points tracker and live
// transcript already do (as long as a specific window/tab is shared rather
// than "entire screen").
export function useTeleprompter(
  script: string | null,
  isActive: boolean,
  transcriptLines: string[],
  lastActivityAt: number | null
) {
  const scriptLines = useMemo(
    () =>
      (script ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    [script]
  );

  const [matchedIndex, setMatchedIndex] = useState(-1);
  const [showCue, setShowCue] = useState(false);

  // The following three blocks adjust state during render rather than in an
  // effect, per https://react.dev/learn/you-might-not-need-an-effect - each
  // compares against the previous render's value to reset/advance exactly
  // once when that value actually changes.

  // Reset match progress whenever the script itself changes.
  const [prevScript, setPrevScript] = useState(script);
  if (script !== prevScript) {
    setPrevScript(script);
    setMatchedIndex(-1);
    setShowCue(false);
  }

  // Advance match position as new transcript lines land.
  const [prevLines, setPrevLines] = useState(transcriptLines);
  if (transcriptLines !== prevLines) {
    setPrevLines(transcriptLines);
    if (scriptLines.length > 0 && transcriptLines.length > 0) {
      const spokenText = transcriptLines.join(" ");
      setMatchedIndex((prev) => matchScriptProgress(scriptLines, spokenText, prev));
    }
  }

  // Hide the cue the moment new activity (speech) lands.
  const [prevActivity, setPrevActivity] = useState(lastActivityAt);
  if (lastActivityAt !== prevActivity) {
    setPrevActivity(lastActivityAt);
    setShowCue(false);
  }

  // Poll for a pause and surface the next line while one's underway - this
  // genuinely subscribes to an external clock, so it stays an effect.
  useEffect(() => {
    if (!isActive || scriptLines.length === 0) return;
    const id = setInterval(() => {
      if (lastActivityAt === null) return;
      const paused = Date.now() - lastActivityAt > PAUSE_THRESHOLD_MS;
      const hasMore = matchedIndex < scriptLines.length - 1;
      if (paused && hasMore) setShowCue(true);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isActive, scriptLines.length, lastActivityAt, matchedIndex]);

  const nextLine = matchedIndex + 1 < scriptLines.length ? scriptLines[matchedIndex + 1] : null;

  return {
    hasScript: scriptLines.length > 0,
    cueText: showCue ? nextLine : null,
    coveredCount: matchedIndex + 1,
    totalLines: scriptLines.length,
    scriptLines,
    matchedIndex,
  };
}
