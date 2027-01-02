"use client";

import { useState } from "react";
import { createProject } from "@/app/(app)/projects/new/actions";
import { AiDraftAssistant } from "./ai-draft-assistant";
import { ProjectTemplates } from "./project-templates";
import type { ProjectDraft } from "@/lib/ai/draft-project";

export function NewProjectForm() {
  const [title, setTitle] = useState("");
  const [timeLimitMinutes, setTimeLimitMinutes] = useState("3");
  const [points, setPoints] = useState([""]);
  const [script, setScript] = useState("");

  function applyDraft(draft: ProjectDraft) {
    setTitle(draft.title);
    setTimeLimitMinutes(String(draft.timeLimitMinutes));
    setPoints(draft.points.length > 0 ? draft.points : [""]);
    setScript(draft.script);
  }

  const fieldClass =
    "rounded-xl border border-black/[.08] bg-white/60 px-3 py-2.5 text-sm outline-none transition-colors focus:border-accent/50 focus:ring-2 focus:ring-accent/20 dark:border-white/[.12] dark:bg-white/[0.03] dark:focus:border-accent/50";

  return (
    <form action={createProject} className="flex flex-col gap-6">
      <ProjectTemplates onPick={applyDraft} />
      <AiDraftAssistant onDraft={applyDraft} />

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">Title</span>
        <input
          name="title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Founder intro video"
          className={fieldClass}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">Time limit (minutes)</span>
        <input
          name="timeLimitMinutes"
          type="number"
          min={0.5}
          step={0.5}
          required
          value={timeLimitMinutes}
          onChange={(e) => setTimeLimitMinutes(e.target.value)}
          className={`w-32 ${fieldClass}`}
        />
      </label>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Points your video must cover
          </span>
          <span className="rounded-full bg-black/[.05] px-2 py-0.5 text-xs text-zinc-500 dark:bg-white/[.08] dark:text-zinc-400">
            {points.filter((p) => p.trim()).length}
          </span>
        </div>
        {points.map((point, i) => (
          <div key={i} className="flex gap-2">
            <input
              name="points"
              value={point}
              onChange={(e) =>
                setPoints((prev) => prev.map((p, j) => (j === i ? e.target.value : p)))
              }
              placeholder={`Point ${i + 1}`}
              className={`flex-1 ${fieldClass}`}
            />
            {points.length > 1 && (
              <button
                type="button"
                onClick={() => setPoints((prev) => prev.filter((_, j) => j !== i))}
                className="px-2 text-sm text-zinc-500 hover:text-accent"
                aria-label={`Remove point ${i + 1}`}
              >
                ✕
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setPoints((prev) => [...prev, ""])}
          className="self-start text-sm font-medium text-accent"
        >
          + Add a point
        </button>
      </div>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          Script <span className="font-normal text-zinc-500">(optional)</span>
        </span>
        <span className="text-xs text-zinc-500">
          One line per beat. If you pause mid-recording, OneTake cues the next
          line on screen — it never ends up in the recorded video.
        </span>
        <textarea
          name="script"
          rows={6}
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder={"Welcome to my project walkthrough\nFirst I'll show you the login flow\n..."}
          className={`resize-y ${fieldClass}`}
        />
      </label>

      <button
        type="submit"
        className="flex h-11 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
      >
        Create project
      </button>
    </form>
  );
}
