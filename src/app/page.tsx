import { Suspense } from "react";
import { existsSync } from "fs";
import { join } from "path";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { Reveal } from "@/components/motion/reveal";
import { HeroMedia } from "@/components/marketing/hero-media";
import { PersonaStories } from "@/components/marketing/persona-stories";
import { ComparisonTable } from "@/components/marketing/comparison-table";

// Drop hero-demo.mp4 (+ optional hero-demo-poster.jpg) into /public and the
// hero switches from the placeholder video-card to the real recording
// automatically - no code change needed.
function heroVideoAssets(): { videoSrc?: string; posterSrc?: string } {
  const hasVideo = existsSync(join(process.cwd(), "public", "hero-demo.mp4"));
  if (!hasVideo) return {};
  const hasPoster = existsSync(join(process.cwd(), "public", "hero-demo-poster.jpg"));
  return { videoSrc: "/hero-demo.mp4", posterSrc: hasPoster ? "/hero-demo-poster.jpg" : undefined };
}

const FEATURES = [
  {
    title: "Points + time limit as input",
    description:
      "Tell OneTake what the video must cover and how long it can be. It guarantees both.",
  },
  {
    title: "Live points tracker",
    description:
      "While you record, points tick off as you speak them, with time left always on screen.",
  },
  {
    title: "Missed point rescue",
    description:
      "Forgot something? Record just that part. OneTake splices it in and re-fits the whole video to your limit.",
  },
  {
    title: "On-device point & script matching",
    description:
      "Tracking what you've said and cueing your script runs on a matching algorithm built into the app — no transcript ever gets sent to a third-party AI to figure that part out.",
  },
];

const STEPS = [
  { title: "Set your points & limit", description: "Tell it what to cover and how long it can run." },
  { title: "Record naturally", description: "Ramble, restart, go on tangents — doesn't matter." },
  { title: "OneTake fits it", description: "Fillers, pauses, and weak takes get cut automatically." },
  { title: "Get your one take", description: "Download a clean video that hits your limit, every time." },
];

// Reads the session (cookies), so it's kept out of the static parts of the
// page and streamed in behind its own <Suspense> boundary instead.
async function HeroCTA() {
  const { userId } = await auth();

  if (userId) {
    return (
      <Link
        href="/dashboard"
        className="mt-10 flex h-12 w-fit items-center justify-center rounded-full bg-accent px-6 text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
      >
        Go to your projects
      </Link>
    );
  }

  return (
    <div className="mt-10 flex flex-col gap-3 sm:flex-row">
      <Link
        href="/sign-up"
        className="flex h-12 items-center justify-center rounded-full bg-accent px-6 text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
      >
        Get started free
      </Link>
      <Link
        href="/sign-in"
        className="flex h-12 items-center justify-center rounded-full border border-black/[.08] px-6 text-sm font-medium transition-colors hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-[#1a1a1a]"
      >
        Sign in
      </Link>
    </div>
  );
}

// Same reasoning as HeroCTA — reads the session, so it's wrapped separately.
async function FinalCTA() {
  const { userId } = await auth();
  if (userId) return null;

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col items-center px-6 py-24 text-center">
      <Reveal>
        <h2 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl dark:text-zinc-50">
          Ready to stop doing retakes?
        </h2>
        <Link
          href="/sign-up"
          className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-accent px-6 text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
        >
          Get started free
        </Link>
      </Reveal>
    </section>
  );
}

export default function Home() {
  const heroMedia = heroVideoAssets();
  return (
    <main className="flex flex-1 flex-col bg-zinc-50 dark:bg-black">
      {/* Hero — left-aligned text, not centered. A symmetric centered hero is
          the single most recognizable "generic template" tell. The mockup
          sits beside it on larger screens as the hero's visual backdrop. */}
      <section className="mx-auto grid w-full max-w-5xl gap-12 px-6 py-20 sm:py-28 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 text-xs font-medium tracking-wide text-accent uppercase">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Recording, guaranteed to fit
          </div>
          <h1 className="max-w-2xl text-5xl font-semibold tracking-tight text-balance text-black sm:text-7xl dark:text-zinc-50">
            One perfect take,{" "}
            <span className="text-accent">guaranteed.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-zinc-600 dark:text-zinc-400">
            Tell OneTake what your video must cover and how long it can be. It
            tracks your points while you record, patches anything you missed,
            and fits it to the limit.
          </p>
          <Suspense fallback={<div className="mt-10 h-12" />}>
            <HeroCTA />
          </Suspense>
        </div>
        <HeroMedia videoSrc={heroMedia.videoSrc} posterSrc={heroMedia.posterSrc} />
      </section>

      {/* Problem framing */}
      <section className="border-y border-black/[.08] bg-white px-6 py-16 dark:border-white/[.145] dark:bg-[#0a0a0a]">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-base text-zinc-600 sm:text-lg dark:text-zinc-400">
            Job portals, take-home tasks, and applications ask for short
            videos with hard limits — &quot;max 3 minutes&quot;, &quot;1 minute
            founder video&quot;. Most people either do endless nervous retakes,
            or upload something rambling and over the limit. OneTake records
            you freely, then gives back what looks like one perfect take.
          </p>
        </Reveal>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-5xl px-6 py-20">
        <Reveal>
          <h2 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl dark:text-zinc-50">
            How it works
          </h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <Reveal key={step.title} delay={i * 0.08} className="flex flex-col items-start gap-2">
              <span className="text-sm font-medium text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="text-base font-semibold text-black dark:text-zinc-50">
                {step.title}
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{step.description}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* It's not built for one kind of video - walk through a few concrete
          people actually sitting down and using it. */}
      <section className="border-t border-black/[.08] bg-white px-6 py-20 dark:border-white/[.145] dark:bg-[#0a0a0a]">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl dark:text-zinc-50">
              Who actually sits down and uses this
            </h2>
            <p className="mt-3 max-w-xl text-zinc-600 dark:text-zinc-400">
              Same product, three very different &quot;I have to send a video
              by today&quot; moments.
            </p>
          </Reveal>
          <PersonaStories />
        </div>
      </section>

      {/* USP features */}
      <section className="border-t border-black/[.08] bg-white px-6 py-20 dark:border-white/[.145] dark:bg-[#0a0a0a]">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl dark:text-zinc-50">
              What no other tool does
            </h2>
          </Reveal>
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {FEATURES.map((feature, i) => (
              <Reveal
                key={feature.title}
                delay={i * 0.08}
                className="group rounded-2xl border border-black/[.08] p-6 transition-colors hover:border-accent/40 dark:border-white/[.145]"
              >
                <h3 className="text-base font-semibold text-black dark:text-zinc-50">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {feature.description}
                </p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.1}>
            <ComparisonTable />
          </Reveal>
        </div>
      </section>

      {/* Final CTA */}
      <Suspense fallback={null}>
        <FinalCTA />
      </Suspense>

      <footer className="border-t border-black/[.08] px-6 py-8 text-center text-sm text-zinc-500 dark:border-white/[.145] dark:text-zinc-500">
        OneTake
      </footer>
    </main>
  );
}
