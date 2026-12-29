"use client";

export function CountdownOverlay({ value }: { value: number }) {
  return (
    <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-black/[.08] bg-black dark:border-white/[.145]">
      <span className="text-7xl font-semibold text-white">{value}</span>
    </div>
  );
}

