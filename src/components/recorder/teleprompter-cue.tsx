export function TeleprompterCue({
  text,
  coveredCount,
  totalLines,
}: {
  text: string | null;
  coveredCount: number;
  totalLines: number;
}) {
  if (!text) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-6 z-50 flex justify-center px-6">
      <div className="pointer-events-none max-w-lg rounded-2xl border border-accent/40 bg-black/85 px-5 py-3 text-center text-white shadow-xl backdrop-blur">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-accent">
          Say next · {coveredCount}/{totalLines}
        </p>
        <p className="mt-1 text-base font-medium">{text}</p>
      </div>
    </div>
  );
}
