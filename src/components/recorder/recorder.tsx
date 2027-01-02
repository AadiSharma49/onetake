"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRecorder } from "@/lib/recorder/useRecorder";
import { useLiveTranscript } from "@/lib/recorder/useLiveTranscript";
import { usePointsMatcher, type TrackedPoint } from "@/lib/recorder/usePointsMatcher";
import { useTeleprompter } from "@/lib/teleprompter/useTeleprompter";
import { usePipWindow } from "@/lib/recorder/usePipWindow";
import { DevicePicker } from "./device-picker";
import { CountdownOverlay } from "./recording-controls";
import { LiveTranscript } from "./live-transcript";
import { PointsTracker } from "./points-tracker";
import { TeleprompterCue } from "./teleprompter-cue";
import { ScriptPanel } from "./script-panel";
import { ScriptEditor } from "./script-editor";
import { CameraBubble } from "./camera-bubble";
import { RecordingHud } from "./recording-hud";
import { RecordingPipContent } from "./recording-pip-content";
import { RenderPanel } from "@/components/render/render-panel";

export function Recorder({
  projectId,
  timeLimitSeconds,
  initialPoints,
  script,
}: {
  projectId: string;
  timeLimitSeconds: number;
  initialPoints: TrackedPoint[];
  script?: string | null;
}) {
  const recorder = useRecorder(projectId);
  const transcript = useLiveTranscript();
  const matcher = usePointsMatcher(projectId, initialPoints);
  const pip = usePipWindow();
  // Local so editing the script (ScriptEditor, below) takes effect for this
  // session's teleprompter without a page reload.
  const [scriptText, setScriptText] = useState(script ?? "");
  const teleprompter = useTeleprompter(
    scriptText,
    recorder.phase === "recording",
    transcript.lines,
    transcript.lastActivityAt
  );

  // Live transcript tracks the recorder's phase rather than being started
  // from the same click handler — phase is the one source of truth for
  // "are we actually recording right now."
  const wasRecordingRef = useRef(false);
  useEffect(() => {
    const isRecording = recorder.phase === "recording";
    if (isRecording && !wasRecordingRef.current) {
      transcript.start();
    } else if (!isRecording && wasRecordingRef.current) {
      transcript.stop();
    }
    wasRecordingRef.current = isRecording;
    // transcript.start/stop are stable (useCallback with no deps) — only
    // recorder.phase should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder.phase]);

  // Feed every new final transcript line to the points matcher (which
  // debounces its own Gemini calls internally).
  useEffect(() => {
    if (transcript.lines.length === 0) return;
    matcher.notifyTranscript(transcript.lines.join(" "));
    // matcher.notifyTranscript is stable per projectId — only new lines
    // should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transcript.lines]);

  if (recorder.phase === "error") {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-4">
        <p className="text-sm text-accent">{recorder.error}</p>
        <button
          type="button"
          onClick={recorder.retry}
          className="rounded-full border border-accent/40 px-4 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent/10"
        >
          Try again
        </button>
      </div>
    );
  }

  if (recorder.phase === "requesting-devices") {
    return <p className="text-sm text-zinc-500">Asking for camera and microphone access…</p>;
  }

  if (recorder.phase === "countdown" || recorder.countdownValue !== null) {
    return <CountdownOverlay value={recorder.countdownValue ?? 0} />;
  }

  if (recorder.phase === "recording") {
    // Only one surface shows the overlay at a time. Once the floating
    // window is open, this tab renders nothing from the recording overlay
    // at all - not even the Stop button - so there's no duplicate copy of
    // it left sitting in OneTake's own page for a screen/window share to
    // pick up. The in-page version is the fallback for when the float
    // window can't exist (unsupported browser) or got closed.
    const pipActive = Boolean(pip.pipWindow);

    return (
      // "dark" forces the studio look regardless of the site's own
      // light/dark setting - a recording HUD benefits from one consistent
      // look, not whatever theme a visitor happened to have picked.
      <div className="dark fixed inset-0 z-30 overflow-y-auto bg-gradient-to-b from-zinc-950 to-black">
        {pipActive && pip.pipWindow ? (
          createPortal(
            <RecordingPipContent
              stream={recorder.liveCameraStream}
              elapsedMs={recorder.elapsedMs}
              scriptLines={teleprompter.scriptLines}
              matchedIndex={teleprompter.matchedIndex}
              onStop={recorder.stop}
            />,
            pip.pipWindow.document.body
          )
        ) : (
          <>
            <CameraBubble stream={recorder.liveCameraStream} />
            <TeleprompterCue
              text={teleprompter.cueText}
              coveredCount={teleprompter.coveredCount}
              totalLines={teleprompter.totalLines}
            />
            <RecordingHud
              elapsedMs={recorder.elapsedMs}
              onStop={recorder.stop}
              onPopOut={pip.isSupported ? pip.openPip : undefined}
            />
            <div className="mx-auto flex w-full max-w-xs flex-col gap-3 px-6 pb-32 pt-8 sm:fixed sm:left-6 sm:top-8 sm:mx-0 sm:pb-6">
              {!pip.isSupported && (
                <p className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 text-xs text-zinc-400 shadow-lg shadow-black/40 backdrop-blur-xl">
                  Sharing a different tab or window hides this panel while
                  you present. Chrome/Edge can pop it into an always-on-top
                  floating window instead — this browser doesn&apos;t
                  support that, so keep this tab visible (e.g. a second
                  monitor) if you need to see it while recording.
                </p>
              )}
              <PointsTracker
                points={matcher.points}
                elapsedMs={recorder.elapsedMs}
                timeLimitSeconds={timeLimitSeconds}
              />
              <ScriptPanel lines={teleprompter.scriptLines} matchedIndex={teleprompter.matchedIndex} />
              <LiveTranscript
                lines={transcript.lines}
                interimText={transcript.interimText}
                isSupported={transcript.isSupported}
              />
            </div>
          </>
        )}
        {recorder.error && (
          <p className="fixed inset-x-6 top-6 z-50 mx-auto max-w-sm rounded-3xl border border-accent/40 bg-accent/10 p-4 text-sm text-accent shadow-lg shadow-black/40 backdrop-blur-xl">
            {recorder.error}
          </p>
        )}
      </div>
    );
  }

  if (recorder.phase === "stopping") {
    return <p className="text-sm text-zinc-500">Finishing upload…</p>;
  }

  if (recorder.phase === "stopped") {
    return <RenderPanel projectId={projectId} />;
  }

  // idle
  return (
    <div className="flex flex-col gap-6">
      <DevicePicker
        cameras={recorder.cameras}
        mics={recorder.mics}
        selectedCameraId={recorder.selectedCameraId}
        selectedMicId={recorder.selectedMicId}
        onSelectCamera={recorder.setSelectedCameraId}
        onSelectMic={recorder.setSelectedMicId}
        cameraOff={recorder.cameraOff}
        onToggleCameraOff={recorder.setCameraOff}
        previewStream={recorder.previewStream}
        micLevel={recorder.micLevel}
      />
      {initialPoints.length > 0 && (
        <div className="rounded-2xl border border-black/[.08] p-4 dark:border-white/[.145]">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Points to cover
          </span>
          <ul className="mt-2 flex flex-col gap-1 text-sm text-zinc-600 dark:text-zinc-400">
            {initialPoints.map((point) => (
              <li key={point.id}>• {point.text}</li>
            ))}
          </ul>
        </div>
      )}
      <ScriptEditor projectId={projectId} script={scriptText} onSaved={setScriptText} />
      <button
        type="button"
        onClick={() => {
          // Opened from this click, not from an effect once recording
          // begins - Chrome only grants Document Picture-in-Picture a
          // window when called directly from a live user gesture, and the
          // countdown/permission prompts ahead burn through that window
          // before "recording" phase is ever reached.
          if (pip.isSupported) void pip.openPip();
          recorder.start();
        }}
        className="flex h-12 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
      >
        Start recording
      </button>
    </div>
  );
}
