export type InviteEmailDraft = {
  to: string;
  subject: string;
  body: string;
  mailtoHref: string;
  copyText: string;
};

export function buildInviteEmail(input: {
  inviteeName: string;
  inviteeEmail: string;
  managerName: string;
  inviteLink: string;
}): InviteEmailDraft {
  const to = input.inviteeEmail.trim();
  const inviteeName = input.inviteeName.trim() || "there";
  const managerName = input.managerName.trim() || "Your manager";
  const subject = "Join the org chart";
  const body = [
    `Hi ${inviteeName},`,
    "",
    `${managerName} added you to the org chart. Open this invite link to create your password. Your username is your email address:`,
    "",
    input.inviteLink,
    "",
    "This link expires in 14 days.",
  ].join("\n");

  return {
    to,
    subject,
    body,
    mailtoHref: `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    copyText: [`To: ${to}`, `Subject: ${subject}`, "", body].join("\n"),
  };
}
