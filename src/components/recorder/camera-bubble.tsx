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
    <div className="pointer-events-none fixed bottom-24 right-6 z-40 h-36 w-36 rounded-full sm:bottom-28 sm:h-48 sm:w-48">
      {/* Soft ambient glow behind the bubble, not just a hard ring. */}
      <div className="absolute -inset-4 rounded-full bg-accent/25 blur-2xl" />
      <div className="absolute -inset-2 animate-pulse rounded-full bg-gradient-to-br from-accent/50 to-transparent blur-md" />
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-accent to-accent/40 p-[3px] shadow-2xl">
        <div className="h-full w-full overflow-hidden rounded-full bg-black">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="h-full w-full scale-x-[-1] object-cover"
          />
        </div>
      </div>
      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-black/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-lg backdrop-blur">
        You
      </span>
    </div>
  );
}
