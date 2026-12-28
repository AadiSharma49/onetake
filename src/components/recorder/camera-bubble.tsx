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
    <div className="pointer-events-none fixed bottom-6 right-6 z-40 h-32 w-32 overflow-hidden rounded-full border-2 border-white shadow-xl sm:h-40 sm:w-40 dark:border-[#0a0a0a]">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="h-full w-full scale-x-[-1] object-cover"
      />
    </div>
  );
}
