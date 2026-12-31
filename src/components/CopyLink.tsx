"use client";

import { useState } from "react";

export function CopyLink({ link, label = "Copy link" }: { link: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--line)] bg-[var(--accent-soft)] p-3">
      <code className="break-all text-sm text-[var(--foreground)]">{link}</code>
      <button
        type="button"
        onClick={copy}
        className="self-start rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm text-white hover:bg-[var(--accent-hover)]"
      >
        {copied ? "Copied" : label}
      </button>
    </div>
  );
}
