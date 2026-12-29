"use client";

import { useEffect, useRef } from "react";

// Floating live preview of the camera track while recording - a preview of
// the same track already being captured, not a second feed. Fixed-position
// like Loom's webcam bubble; muted since this is a silent self-view, not a
// second audio source (the dedicated mic track is the only audio recorded).
export function CameraBubble({ stream }: { stream: MediaStream | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  if (!stream) return null;

  return (
    <div className="pointer-events-none fixed bottom-24 right-6 z-40 h-32 w-32 rounded-full sm:bottom-28 sm:h-40 sm:w-40">
      <div className="absolute inset-0 rounded-full ring-2 ring-accent/70" />
      <div className="absolute -inset-1 animate-pulse rounded-full ring-4 ring-accent/20" />
      <div className="absolute inset-[3px] overflow-hidden rounded-full shadow-2xl">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full scale-x-[-1] object-cover"
        />
      </div>
    </div>
  );
}
