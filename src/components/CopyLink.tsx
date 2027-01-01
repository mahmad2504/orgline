"use client";

import { useState } from "react";
import { copyText } from "@/lib/copy-text";

export function CopyLink({ link, label = "Copy link" }: { link: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const copiedOk = await copyText(link);
    if (!copiedOk) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--line)] bg-[var(--accent-soft)] p-3">
      <code className="break-all text-sm text-[var(--foreground)]">{link}</code>
      <button
        type="button"
        onClick={copy}
        className="email-action self-start rounded-md bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
      >
        {copied ? "Copied" : label}
      </button>
    </div>
  );
}
