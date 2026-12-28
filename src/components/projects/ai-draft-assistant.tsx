"use client";

import { useState } from "react";
import type { ProjectDraft } from "@/lib/ai/draft-project";

export function AiDraftAssistant({ onDraft }: { onDraft: (draft: ProjectDraft) => void }) {
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    if (!prompt.trim()) return;
    setStatus("loading");
    setError(null);
    try {
      const res = await fetch("/api/assistant/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Draft failed");
      onDraft(data as ProjectDraft);
      setStatus("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Draft failed");
      setStatus("error");
    }
  }

  return (
    <div className="rounded-xl border border-accent/30 bg-accent/5 p-4">
      <span className="flex items-center gap-1.5 text-sm font-medium text-accent">
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
          <path d="M12 2l1.8 5.6L19 9l-5.2 1.4L12 16l-1.8-5.6L5 9l5.2-1.4z" />
        </svg>
        Draft with AI
      </span>
      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
        Describe the video in a sentence or two — it&apos;ll suggest a title,
        time limit, points, and script. You can edit everything after.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              generate();
            }
          }}
          placeholder="e.g. A 60 second founder intro for investors"
          className="flex-1 rounded-lg border border-black/[.08] bg-transparent px-3 py-2 text-sm outline-none focus:border-accent/50 dark:border-white/[.145]"
        />
        <button
          type="button"
          onClick={generate}
          disabled={status === "loading" || !prompt.trim()}
          className="flex h-9 shrink-0 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-opacity disabled:opacity-50"
        >
          {status === "loading" ? "Drafting…" : "Generate"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-accent">{error}</p>}
    </div>
  );
}
