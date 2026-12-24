"use client";

import { useState } from "react";

export function CopyScorecardLink({ renderId }: { renderId: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}/share/${renderId}/scorecard`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" onClick={copy} className="self-start text-sm text-accent underline">
      {copied ? "Link copied!" : "Copy scorecard link"}
    </button>
  );
}
