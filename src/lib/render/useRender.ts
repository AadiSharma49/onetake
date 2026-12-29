"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Segment } from "@/lib/render/cut-list";
import type { DeliveryReport } from "@/lib/render/delivery-report";
import type { Chapter } from "@/lib/render/chapters";

export type RenderState =
  | "idle"
  | "reviewing"
  | "starting"
  | "QUEUED"
  | "PROCESSING"
  | "DONE"
  | "FAILED";

export interface TrimmedRange extends Segment {
  text: string;
}

export interface RenderPreview {
  timeLimitSeconds: number;
  finalSeconds: number;
  trimmedRanges: TrimmedRange[];
  report: DeliveryReport;
  chapters: Chapter[];
}

const POLL_INTERVAL_MS = 3000;

export function useRender(projectId: string) {
  const [status, setStatus] = useState<RenderState>("idle");
  const [renderId, setRenderId] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [srtUrl, setSrtUrl] = useState<string | null>(null);
  const [highlightUrl, setHighlightUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<RenderPreview | null>(null);
  const [vetoed, setVetoed] = useState<Segment[]>([]);
  const [deliveryReport, setDeliveryReport] = useState<DeliveryReport | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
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
            highlightUrl: string | null;
            deliveryReport: DeliveryReport | null;
            chapters: Chapter[] | null;
          };
          setStatus(data.status);
          if (data.status === "DONE" || data.status === "FAILED") {
            setOutputUrl(data.outputUrl);
            setSrtUrl(data.srtUrl);
            setHighlightUrl(data.highlightUrl);
            setDeliveryReport(data.deliveryReport);
            setChapters(data.chapters ?? []);
            stopPolling();
          }
        } catch {
          // Transient network hiccup — the next tick retries.
        }
      }, POLL_INTERVAL_MS);
    },
    [projectId, stopPolling]
  );

  const fetchPreview = useCallback(
    async (nextVetoed: Segment[]) => {
      const res = await fetch(`/api/projects/${projectId}/renders/preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vetoedRanges: nextVetoed }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: undefined }));
        throw new Error(body.error ?? "Could not load the cut-list preview.");
      }
      return (await res.json()) as RenderPreview;
    },
    [projectId]
  );

  // Opens the review step: shows exactly what the auto-fit algorithm
  // decided to cut, before anything is actually rendered.
  const review = useCallback(async () => {
    setError(null);
    setStatus("reviewing");
    setVetoed([]);
    try {
      setPreview(await fetchPreview([]));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the cut-list preview.");
      setStatus("idle");
    }
  }, [fetchPreview]);

  // Toggling a trimmed range back "in" protects it like a covered point —
  // the algorithm trims an equivalent amount of time from elsewhere
  // instead, rather than silently going over the time limit.
  const toggleVeto = useCallback(
    async (range: Segment) => {
      const isVetoed = vetoed.some((v) => v.start === range.start && v.end === range.end);
      const next = isVetoed
        ? vetoed.filter((v) => !(v.start === range.start && v.end === range.end))
        : [...vetoed, range];
      setVetoed(next);
      try {
        setPreview(await fetchPreview(next));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not update the cut-list preview.");
      }
    },
    [vetoed, fetchPreview]
  );

  const cancelReview = useCallback(() => {
    setStatus("idle");
    setPreview(null);
    setVetoed([]);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setStatus("starting");
    try {
      const res = await fetch(`/api/projects/${projectId}/renders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vetoedRanges: vetoed }),
      });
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
  }, [projectId, poll, vetoed]);

  useEffect(() => stopPolling, [stopPolling]);

  return {
    status,
    renderId,
    outputUrl,
    srtUrl,
    highlightUrl,
    error,
    preview,
    vetoed,
    deliveryReport,
    chapters,
    review,
    toggleVeto,
    cancelReview,
    start,
  };
}
