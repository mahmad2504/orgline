"use client";

import { useState } from "react";
import { buildInviteEmail } from "@/lib/invite-email";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  }
}

export function InviteEmail({
  inviteeName,
  inviteeEmail,
  managerName,
  inviteLink,
}: {
  inviteeName: string;
  inviteeEmail: string;
  managerName: string;
  inviteLink: string;
}) {
  const draft = buildInviteEmail({
    inviteeName,
    inviteeEmail,
    managerName,
    inviteLink,
  });
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  async function copyEmail() {
    const copiedOk = await copyText(draft.copyText);
    if (!copiedOk) return;
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1500);
  }

  async function copyLink() {
    const copiedOk = await copyText(inviteLink);
    if (!copiedOk) return;
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1500);
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <a
        href={draft.mailtoHref}
        className="email-action rounded-md bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
      >
        Open email
      </a>
      <button
        type="button"
        onClick={copyEmail}
        className="email-action rounded-md border border-[var(--line)] bg-white hover:bg-[var(--background)]"
      >
        {copiedEmail ? "Copied" : "Copy email"}
      </button>
      <button
        type="button"
        onClick={copyLink}
        className="email-action rounded-md border border-[var(--line)] bg-white hover:bg-[var(--background)]"
      >
        {copiedLink ? "Copied" : "Copy invite link"}
      </button>
    </div>
  );
}
