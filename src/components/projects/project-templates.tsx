"use client";

import { PROJECT_TEMPLATES } from "@/lib/projects/templates";
import type { ProjectDraft } from "@/lib/ai/draft-project";

// Instant, zero-cost alternative to the AI draft assistant below it - picks
// a canned starting point instead of waiting on a model call. Both paths
// feed the same applyDraft(), so the rest of the form doesn't know or care
// which one filled it in.
export function ProjectTemplates({ onPick }: { onPick: (draft: ProjectDraft) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Start from a template
      </span>
      <div className="flex flex-wrap gap-2">
        {PROJECT_TEMPLATES.map((template) => (
          <button
            key={template.key}
            type="button"
            onClick={() => onPick(template)}
            className="rounded-full border border-black/[.08] px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-accent/40 hover:text-accent dark:border-white/[.145] dark:text-zinc-400"
          >
            {template.label}
          </button>
        ))}
      </div>
    </div>
  );
}
