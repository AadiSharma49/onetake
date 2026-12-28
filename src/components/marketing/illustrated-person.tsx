// Shared illustrated-person building block, used by both the hero camera
// bubble and the "who uses this" persona stories. Not photorealistic (no
// image/video generation available) - this aims for a polished,
// properly-proportioned flat-with-depth style (closer to Linear/Notion
// illustration) instead of the earlier flat floating-head shapes.
export type PersonVariant = "founder" | "engineer" | "analyst" | "student" | "manager";

const PALETTES: Record<
  PersonVariant,
  { skin: string; skinShadow: string; hair: string; hairHighlight: string; shirt: string; shirtShadow: string }
> = {
  founder: {
    skin: "#e8b48a",
    skinShadow: "#d49d6f",
    hair: "#241b16",
    hairHighlight: "#3a2c22",
    shirt: "#3457d5",
    shirtShadow: "#2944ad",
  },
  engineer: {
    skin: "#f0c8a0",
    skinShadow: "#dbae7f",
    hair: "#141414",
    hairHighlight: "#2a2a2a",
    shirt: "#2e7d4f",
    shirtShadow: "#235f3d",
  },
  analyst: {
    skin: "#c88a5e",
    skinShadow: "#ab7148",
    hair: "#120d09",
    hairHighlight: "#271c15",
    shirt: "#8a3ffc",
    shirtShadow: "#6c2fd1",
  },
  student: {
    skin: "#f0c8a0",
    skinShadow: "#dbae7f",
    hair: "#3d2b1f",
    hairHighlight: "#52402f",
    shirt: "#e8362b",
    shirtShadow: "#c22a20",
  },
  manager: {
    skin: "#c88a5e",
    skinShadow: "#ab7148",
    hair: "#17120d",
    hairHighlight: "#2d241c",
    shirt: "#1f8a5f",
    shirtShadow: "#176b49",
  },
};

// Face is drawn once and reused - only hair silhouette, accessories and
// palette change per persona, which keeps proportions consistent instead of
// each variant being a hand-tuned one-off that subtly looks "off".
function Face({ variant }: { variant: PersonVariant }) {
  const p = PALETTES[variant];
  return (
    <>
      <defs>
        <radialGradient id={`skin-${variant}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={p.skin} />
          <stop offset="100%" stopColor={p.skinShadow} />
        </radialGradient>
      </defs>
      {/* head */}
      <circle cx="28" cy="26" r="15" fill={`url(#skin-${variant})`} />
      {/* ears */}
      <circle cx="14" cy="27" r="2.6" fill={p.skinShadow} />
      <circle cx="42" cy="27" r="2.6" fill={p.skinShadow} />
      {/* eyebrows */}
      <rect x="20" y="23" width="6" height="1.6" rx="0.8" fill={p.hair} opacity={0.85} />
      <rect x="30" y="23" width="6" height="1.6" rx="0.8" fill={p.hair} opacity={0.85} />
      {/* eyes */}
      <circle cx="23" cy="27.5" r="1.4" fill="#2a1f1a" />
      <circle cx="33" cy="27.5" r="1.4" fill="#2a1f1a" />
      {/* nose shadow */}
      <path d="M27.3 28.5c-.3 1.4-.9 2.3-.9 2.9 0 .7.7 1 1.6 1" stroke={p.skinShadow} strokeWidth="1" fill="none" strokeLinecap="round" />
      {/* smile */}
      <path d="M23.5 34c1.4 1.6 7.6 1.6 9 0" stroke="#7a3f2a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {/* hair, per-variant silhouette */}
      {variant === "founder" && (
        <path d="M12 23a16 16 0 0 1 32 0c0-4-3-12-16-12s-16 8-16 12z" fill={p.hair} />
      )}
      {variant === "engineer" && (
        <>
          <path d="M11 21a17 17 0 0 1 34 0c-4-4-11-2-17-2s-13-2-17 2z" fill={p.hair} />
          <circle cx="23" cy="27.5" r="3.2" fill="none" stroke="#1a1a1a" strokeWidth="1" opacity={0.7} />
          <circle cx="33" cy="27.5" r="3.2" fill="none" stroke="#1a1a1a" strokeWidth="1" opacity={0.7} />
          <path d="M26.2 27.5h3.6" stroke="#1a1a1a" strokeWidth="1" opacity={0.7} />
        </>
      )}
      {variant === "analyst" && (
        <>
          <path d="M12 20a16 16 0 0 1 32 0v4c-4-5-11-6-16-6s-12 1-16 6z" fill={p.hair} />
          <rect x="18" y="25.5" width="9" height="3.6" rx="1.8" fill="none" stroke="#1a1a1a" strokeWidth="1.1" opacity={0.75} />
          <rect x="29" y="25.5" width="9" height="3.6" rx="1.8" fill="none" stroke="#1a1a1a" strokeWidth="1.1" opacity={0.75} />
          <path d="M27 27.3h2" stroke="#1a1a1a" strokeWidth="1.1" opacity={0.75} />
        </>
      )}
      {variant === "student" && (
        <path d="M11 22a17 17 0 0 1 34 0c-3-6-10-4-17-4s-14-2-17 4z" fill={p.hair} />
      )}
      {variant === "manager" && (
        <path d="M12 19.5a16 16 0 0 1 32 1.5v3c-4-6-11-7-16-7s-12 1-16 7v-4.5z" fill={p.hair} />
      )}
      {/* hair highlight sliver for a touch of depth */}
      {(variant === "founder" || variant === "student" || variant === "manager") && (
        <path d="M18 15c3-2 7-3 10-3" stroke={p.hairHighlight} strokeWidth="1.4" fill="none" strokeLinecap="round" opacity={0.6} />
      )}
    </>
  );
}

// Head-and-shoulders bust - used in the hero's round camera bubble.
export function PersonBust({ variant }: { variant: PersonVariant }) {
  const p = PALETTES[variant];
  return (
    <svg viewBox="0 0 56 56" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`shirt-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.shirt} />
          <stop offset="100%" stopColor={p.shirtShadow} />
        </linearGradient>
      </defs>
      <path d="M6 56c0-12 10-19 22-19s22 7 22 19z" fill={`url(#shirt-${variant})`} />
      <rect x="22" y="34" width="12" height="10" fill={PALETTES[variant].skinShadow} />
      <g transform="translate(0, 4)">
        <Face variant={variant} />
      </g>
    </svg>
  );
}

// Sitting-at-a-desk figure, facing a monitor that shows a tiny OneTake REC
// frame - used by the persona story cards.
export function PersonAtDesk({ variant }: { variant: PersonVariant }) {
  const p = PALETTES[variant];
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`desk-shirt-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.shirt} />
          <stop offset="100%" stopColor={p.shirtShadow} />
        </linearGradient>
      </defs>

      {/* desk */}
      <rect x="4" y="96" width="112" height="6" rx="2" fill="currentColor" className="text-zinc-200 dark:text-zinc-800" />

      {/* monitor showing a tiny OneTake REC frame */}
      <rect
        x="30"
        y="44"
        width="60"
        height="42"
        rx="5"
        className="fill-white dark:fill-[#0a0a0a]"
        stroke="var(--accent)"
        strokeWidth="2"
        opacity={0.9}
      />
      <rect x="35" y="49" width="50" height="28" rx="2" fill={p.shirt} opacity={0.1} />
      <circle cx="41" cy="54" r="2" fill="#e8362b" />
      <rect x="46" y="53" width="20" height="2" rx="1" className="fill-zinc-300 dark:fill-zinc-700" />
      <rect x="39" y="60" width="42" height="2" rx="1" className="fill-zinc-300 dark:fill-zinc-700" />
      <rect x="39" y="65" width="30" height="2" rx="1" className="fill-zinc-300 dark:fill-zinc-700" />
      <circle cx="78" cy="70" r="3.5" fill="none" stroke="var(--accent)" strokeWidth="1.3" opacity={0.7} />
      <rect x="58" y="86" width="4" height="10" className="fill-zinc-300 dark:fill-zinc-700" />
      <rect x="48" y="96" width="24" height="3" rx="1.5" className="fill-zinc-300 dark:fill-zinc-700" />

      {/* chair back, behind the person */}
      <rect x="18" y="58" width="48" height="36" rx="12" className="fill-zinc-100 dark:fill-zinc-900" />

      {/* person, sat lower/further back so the monitor reads as in front */}
      <path d="M10 118c0-17 14-27 32-27s32 10 32 27z" fill={`url(#desk-shirt-${variant})`} />
      <rect x="32" y="78" width="16" height="16" fill={p.skinShadow} />
      <g transform="translate(14, 44) scale(0.95)">
        <Face variant={variant} />
      </g>
    </svg>
  );
}
