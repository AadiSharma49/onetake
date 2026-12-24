"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RenderState = "idle" | "starting" | "QUEUED" | "PROCESSING" | "DONE" | "FAILED";

const POLL_INTERVAL_MS = 3000;

export function useRender(projectId: string) {
  const [status, setStatus] = useState<RenderState>("idle");
  const [renderId, setRenderId] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [srtUrl, setSrtUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  }, []);

  const poll = useCallback(
    (id: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const res = await fetch(`/api/projects/${projectId}/renders/${id}`);
          if (!res.ok) return;
          const data = (await res.json()) as {
            status: RenderState;
            outputUrl: string | null;
            srtUrl: string | null;
          };
          setStatus(data.status);
          if (data.status === "DONE" || data.status === "FAILED") {
            setOutputUrl(data.outputUrl);
            setSrtUrl(data.srtUrl);
            stopPolling();
          }
        } catch {
          // Transient network hiccup — the next tick retries.
        }
      }, POLL_INTERVAL_MS);
    },
    [projectId, stopPolling]
  );

  const start = useCallback(async () => {
    setError(null);
    setStatus("starting");
    try {
      const res = await fetch(`/api/projects/${projectId}/renders`, { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: undefined }));
        throw new Error(body.error ?? "Could not start the render.");
      }
      const { renderId: id } = (await res.json()) as { renderId: string };
      setRenderId(id);
      setStatus("QUEUED");
      poll(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the render.");
      setStatus("idle");
    }
  }, [projectId, poll]);

  useEffect(() => stopPolling, [stopPolling]);

  return { status, renderId, outputUrl, srtUrl, error, start };
}
