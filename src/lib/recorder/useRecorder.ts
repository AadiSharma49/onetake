"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getCameraStream,
  getMicStream,
  getScreenStream,
  isScreenRecordingSupported,
  listDevices,
  pickAudioMimeType,
  pickVideoMimeType,
  stopStream,
} from "./media";
import { createChunkUploader } from "./upload-queue";
import type { RecorderPhase, TrackKind } from "./types";

const CHUNK_TIMESLICE_MS = 5000;
const COUNTDOWN_SECONDS = 3;

// One of these per active track (screen always, camera unless turned off, mic always).
interface TrackController {
  kind: TrackKind;
  stream: MediaStream;
  recorder: MediaRecorder;
  recordingId: string;
  nextChunkIndex: number;
  pendingUploads: Promise<void>[];
  failed: boolean;
}

async function createRecordingRow(
  projectId: string,
  kind: TrackKind,
  mimeType: string
): Promise<{ recordingId: string }> {
  const res = await fetch(`/api/projects/${projectId}/recordings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, mimeType, startOffsetMs: 0 }),
  });
  if (!res.ok) throw new Error(`Could not create ${kind} recording.`);
  return res.json();
}

function friendlyErrorMessage(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === "NotAllowedError") {
      return "Permission was denied. Allow camera/mic/screen access and try again.";
    }
    if (err.name === "NotFoundError") {
      return "No matching camera or microphone was found.";
    }
  }
  return err instanceof Error ? err.message : "Something went wrong starting the recorder.";
}

export function useRecorder(projectId: string) {
  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [selectedMicId, setSelectedMicId] = useState<string | null>(null);
  const [cameraOff, setCameraOff] = useState(false);
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  // Bumped by retry() to force the setup effect below to run again after a
  // permission-denied / no-device error, without needing a full page reload.
  const [retryToken, setRetryToken] = useState(0);
  // The actual camera track being recorded, once recording starts - distinct
  // from previewStream (the pre-record device-check stream, which stops
  // existing the moment start() acquires fresh tracks). This is what the
  // live camera bubble renders during the "recording" phase; it's a
  // preview of the same track already being captured, not a separate feed.
  const [liveCameraStream, setLiveCameraStream] = useState<MediaStream | null>(null);

  const tracksRef = useRef<TrackController[]>([]);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);
  const audioAnalyserRef = useRef<{ ctx: AudioContext; raf: number } | null>(null);
  const uploadingCountRef = useRef(0);
  // Mirrors previewStream/selected*Id in refs so effect cleanups and the
  // device-swap effect below can always read the *current* value instead of
  // whatever was in scope when their effect last actually ran. Using the
  // state variables directly in a cleanup closure was the bug: an effect
  // with `[cameraOff]` as its only dependency only reruns (and only gets a
  // fresh closure) when cameraOff changes, so its cleanup kept referencing
  // previewStream from the render where the effect last fired — which, for
  // the final unmount effect (deps `[]`), is permanently `null`. That's why
  // leaving the page without clicking "Start recording" left the camera/mic
  // indicator lit: the cleanup that should have stopped them was stopping
  // `null`.
  const previewStreamRef = useRef<MediaStream | null>(null);
  const appliedCameraIdRef = useRef<string | null>(null);
  const appliedMicIdRef = useRef<string | null>(null);
  const selectedCameraIdRef = useRef<string | null>(null);
  const selectedMicIdRef = useRef<string | null>(null);

  useEffect(() => {
    selectedCameraIdRef.current = selectedCameraId;
  }, [selectedCameraId]);
  useEffect(() => {
    selectedMicIdRef.current = selectedMicId;
  }, [selectedMicId]);

  // --- Pre-record: acquire camera + mic for preview/meter, list devices ---
  useEffect(() => {
    let cancelled = false;

    async function setup() {
      if (!isScreenRecordingSupported()) {
        setError("Screen recording isn't supported in this browser (common on mobile).");
        setPhase("error");
        return;
      }
      setPhase("requesting-devices");
      try {
        // Checked after EVERY acquisition, not just once at the end. In dev,
        // React Strict Mode mounts this effect, cleans it up, then mounts it
        // again — the stale first run must stop before it ever reaches
        // getCameraStream(), or it races the real run for the same
        // (often exclusive-lock) camera device. Losing that race doesn't
        // throw on most drivers — it just delivers a track with no frames,
        // which is why the symptom was a silent black preview, not an error.
        //
        // Re-requests whatever device was already selected (refs, not state,
        // so this effect doesn't need them as dependencies) rather than
        // always the OS default — otherwise toggling "Camera off" back on
        // silently reverted to the default camera instead of the one the
        // user had actually picked.
        const mic = await getMicStream(selectedMicIdRef.current ?? undefined);
        if (cancelled) {
          stopStream(mic);
          return;
        }

        const cam = cameraOff ? null : await getCameraStream(selectedCameraIdRef.current ?? undefined);
        if (cancelled) {
          stopStream(mic);
          stopStream(cam);
          return;
        }

        const combined = new MediaStream([
          ...(cam?.getVideoTracks() ?? []),
          ...mic.getAudioTracks(),
        ]);
        previewStreamRef.current = combined;
        setPreviewStream(combined);
        startMicMeter(mic);

        // Sync selection state to the device actually granted (its real
        // deviceId, from the live track's settings) rather than just the
        // first entry in the device list — those can disagree with whatever
        // the browser picked as its default.
        appliedCameraIdRef.current = cam?.getVideoTracks()[0]?.getSettings().deviceId ?? null;
        appliedMicIdRef.current = mic.getAudioTracks()[0]?.getSettings().deviceId ?? null;
        if (appliedCameraIdRef.current) setSelectedCameraId(appliedCameraIdRef.current);
        if (appliedMicIdRef.current) setSelectedMicId(appliedMicIdRef.current);

        const { cameras: cams, mics: micList } = await listDevices();
        if (cancelled) return;
        setCameras(cams);
        setMics(micList);
        setPhase("idle");
      } catch (err) {
        if (cancelled) return;
        setError(friendlyErrorMessage(err));
        setPhase("error");
      }
    }

    setup();
    return () => {
      cancelled = true;
      stopStream(previewStreamRef.current);
      previewStreamRef.current = null;
      stopMicMeter();
    };
    // Re-run only when the camera-off toggle changes (or a retry) — live
    // device switching while already idle is handled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraOff, retryToken]);

  // --- Live device swap: re-acquire only the track that changed, in place,
  // while the user is still looking at the pre-record preview. Mutating the
  // existing MediaStream's tracks (rather than replacing previewStream with
  // a new object) is deliberate — the <video> element already watching it
  // picks up add/removeTrack automatically, no extra plumbing needed. ---
  useEffect(() => {
    if (phase !== "idle" || !previewStreamRef.current) return;
    let cancelled = false;

    async function swap() {
      const stream = previewStreamRef.current;
      if (!stream) return;
      try {
        if (!cameraOff && selectedCameraId && selectedCameraId !== appliedCameraIdRef.current) {
          const newCam = await getCameraStream(selectedCameraId);
          if (cancelled) {
            stopStream(newCam);
            return;
          }
          for (const track of stream.getVideoTracks()) {
            stream.removeTrack(track);
            track.stop();
          }
          for (const track of newCam.getVideoTracks()) stream.addTrack(track);
          appliedCameraIdRef.current = selectedCameraId;
        }

        if (selectedMicId && selectedMicId !== appliedMicIdRef.current) {
          const newMic = await getMicStream(selectedMicId);
          if (cancelled) {
            stopStream(newMic);
            return;
          }
          for (const track of stream.getAudioTracks()) {
            stream.removeTrack(track);
            track.stop();
          }
          for (const track of newMic.getAudioTracks()) stream.addTrack(track);
          appliedMicIdRef.current = selectedMicId;
          startMicMeter(newMic);
        }
      } catch (err) {
        if (!cancelled) setError(friendlyErrorMessage(err));
      }
    }

    swap();
    return () => {
      cancelled = true;
    };
    // startMicMeter is a plain function recreated every render, not a
    // dependency — adding it would re-run this effect (and re-swap devices)
    // on every render instead of only when the selection actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCameraId, selectedMicId, cameraOff, phase]);

  function startMicMeter(micStream: MediaStream) {
    stopMicMeter();
    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(micStream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);

    function tick() {
      analyser.getByteTimeDomainData(data);
      // RMS of the centered waveform, 0..1.
      let sumSquares = 0;
      for (const value of data) {
        const centered = (value - 128) / 128;
        sumSquares += centered * centered;
      }
      setMicLevel(Math.sqrt(sumSquares / data.length));
      const raf = requestAnimationFrame(tick);
      if (audioAnalyserRef.current) audioAnalyserRef.current.raf = raf;
    }
    const raf = requestAnimationFrame(tick);
    audioAnalyserRef.current = { ctx, raf };
  }

  function stopMicMeter() {
    if (audioAnalyserRef.current) {
      cancelAnimationFrame(audioAnalyserRef.current.raf);
      audioAnalyserRef.current.ctx.close();
      audioAnalyserRef.current = null;
    }
    setMicLevel(0);
  }

  // --- beforeunload guard while recording or still uploading ---
  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (phase === "recording" || phase === "stopping" || uploadingCountRef.current > 0) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [phase]);

  const stop = useCallback(async () => {
    if (phase !== "recording") return;
    setPhase("stopping");
    if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);

    const finalDurationMs = Date.now() - startedAtRef.current;

    // MediaRecorder.stop() fires a final ondataavailable before onstop —
    // wait for onstop so that last chunk is queued before we flush uploads.
    await Promise.all(
      tracksRef.current.map(
        (track) =>
          new Promise<void>((resolve) => {
            track.recorder.addEventListener("stop", () => resolve(), { once: true });
            track.recorder.stop();
          })
      )
    );

    for (const track of tracksRef.current) {
      try {
        await Promise.all(track.pendingUploads);
        await fetch(`/api/projects/${projectId}/recordings/${track.recordingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "READY", durationMs: finalDurationMs }),
        });
      } catch {
        await fetch(`/api/projects/${projectId}/recordings/${track.recordingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "FAILED" }),
        }).catch(() => {});
      }
    }

    stopStream(screenStreamRef.current);
    for (const track of tracksRef.current) stopStream(track.stream);
    tracksRef.current = [];
    screenStreamRef.current = null;
    setLiveCameraStream(null);

    setPhase("stopped");
  }, [phase, projectId]);

  const stopRef = useRef(stop);
  stopRef.current = stop;

  const attachTrack = useCallback((kind: TrackKind, stream: MediaStream, mimeType: string, recordingId: string) => {
    const recorder = new MediaRecorder(stream, { mimeType });
    const controller: TrackController = {
      kind,
      stream,
      recorder,
      recordingId,
      nextChunkIndex: 0,
      pendingUploads: [],
      failed: false,
    };

    const uploadChunk = createChunkUploader({
      getUploadUrl: async (chunkIndex) => {
        const res = await fetch(
          `/api/projects/${projectId}/recordings/${recordingId}/chunk-url`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chunkIndex }),
          }
        );
        if (!res.ok) throw new Error("Could not get an upload URL.");
        return res.json();
      },
    });

    recorder.addEventListener("dataavailable", (event) => {
      if (event.data.size === 0) return;
      const chunkIndex = controller.nextChunkIndex++;
      uploadingCountRef.current++;
      const upload = uploadChunk(chunkIndex, event.data)
        .catch((err) => {
          controller.failed = true;
          setError(`A ${kind.toLowerCase()} chunk failed to upload: ${friendlyErrorMessage(err)}`);
        })
        .finally(() => {
          uploadingCountRef.current--;
        });
      controller.pendingUploads.push(upload);
    });

    tracksRef.current.push(controller);
    return recorder;
  }, [projectId]);

  const start = useCallback(async () => {
    setError(null);
    try {
      const screen = await getScreenStream();
      screenStreamRef.current = screen;

      // If the user stops sharing from the browser's own "Stop sharing"
      // bar, treat it the same as clicking our Stop button.
      screen.getVideoTracks()[0]?.addEventListener("ended", () => stopRef.current());

      for (let count = COUNTDOWN_SECONDS; count > 0; count--) {
        setCountdownValue(count);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      setCountdownValue(null);

      const camera = cameraOff ? null : await getCameraStream(selectedCameraId ?? undefined);
      const mic = await getMicStream(selectedMicId ?? undefined);

      // The pre-record preview was holding its own camera/mic tracks this
      // whole time — start() just grabbed fresh ones for the actual
      // recording. Release the preview's now-redundant tracks right away
      // instead of leaving two live captures of the same device open for
      // the entire recording (no effect cleanup below fires for this,
      // since phase changing to "recording" isn't one of its dependencies).
      stopStream(previewStreamRef.current);
      previewStreamRef.current = null;
      setPreviewStream(null);
      stopMicMeter();
      setLiveCameraStream(camera);

      const videoMimeType = pickVideoMimeType();
      const audioMimeType = pickAudioMimeType();

      const { recordingId: screenId } = await createRecordingRow(projectId, "SCREEN", videoMimeType);
      attachTrack("SCREEN", screen, videoMimeType, screenId);

      if (camera) {
        const { recordingId: cameraId } = await createRecordingRow(projectId, "CAMERA", videoMimeType);
        attachTrack("CAMERA", camera, videoMimeType, cameraId);
      }

      const { recordingId: micId } = await createRecordingRow(projectId, "MIC", audioMimeType);
      attachTrack("MIC", mic, audioMimeType, micId);

      startedAtRef.current = Date.now();
      setElapsedMs(0);
      elapsedTimerRef.current = setInterval(() => {
        setElapsedMs(Date.now() - startedAtRef.current);
      }, 250);

      for (const track of tracksRef.current) {
        track.recorder.start(CHUNK_TIMESLICE_MS);
      }
      setPhase("recording");
    } catch (err) {
      stopStream(screenStreamRef.current);
      setLiveCameraStream(null);
      setError(friendlyErrorMessage(err));
      setPhase("error");
    }
  }, [attachTrack, cameraOff, projectId, selectedCameraId, selectedMicId]);

  // Release everything on unmount, however we got there. Reads
  // previewStreamRef rather than the previewStream variable — this effect's
  // deps are `[]`, so its closure would otherwise always see the state as it
  // was on the very first render (null), never the actual live stream.
  useEffect(() => {
    return () => {
      stopStream(previewStreamRef.current);
      stopStream(screenStreamRef.current);
      for (const track of tracksRef.current) stopStream(track.stream);
      stopMicMeter();
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    };
  }, []);

  // Re-runs the device-acquisition effect without a page reload — the only
  // way out of "error" used to be refreshing the whole page, which also
  // threw away any points/script already set up in this session.
  const retry = useCallback(() => {
    setError(null);
    setRetryToken((n) => n + 1);
  }, []);

  return {
    phase,
    error,
    cameras,
    mics,
    selectedCameraId,
    setSelectedCameraId,
    selectedMicId,
    setSelectedMicId,
    cameraOff,
    setCameraOff,
    previewStream,
    liveCameraStream,
    micLevel,
    countdownValue,
    elapsedMs,
    start,
    stop,
    retry,
  };
}
