"use client";

import { useState } from "react";
import { updateProjectScript } from "@/app/(app)/projects/[id]/record/actions";

export function ScriptEditor({
  projectId,
  script,
  onSaved,
}: {
  projectId: string;
  script: string;
  onSaved: (script: string) => void;
}) {
  const [value, setValue] = useState(script);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");

  async function save() {
    setStatus("saving");
    await updateProjectScript(projectId, value);
    onSaved(value);
    setStatus("saved");
    setTimeout(() => setStatus("idle"), 2000);
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-black/[.08] p-4 dark:border-white/[.145]">
      <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Script <span className="font-normal text-zinc-500">(optional)</span>
      </span>
      <span className="text-xs text-zinc-500">
        One line per beat. On a pause mid-recording, OneTake cues the next
        line on screen — it never ends up in the recorded video.
      </span>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={6}
        placeholder={"Welcome to my project walkthrough\nFirst I'll show you the login flow\n..."}
        className="resize-y rounded-lg border border-black/[.08] bg-transparent px-3 py-2 text-sm outline-none focus:border-black/30 dark:border-white/[.145] dark:focus:border-white/30"
      />
      <button
        type="button"
        onClick={save}
        disabled={status === "saving"}
        className="self-start text-sm font-medium text-accent disabled:opacity-60"
      >
        {status === "saved" ? "Saved!" : status === "saving" ? "Saving…" : "Save script"}
      </button>
    </div>
  );
}
