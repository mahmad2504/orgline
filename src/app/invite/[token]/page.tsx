import Link from "next/link";
import { AcceptInviteForm } from "@/components/AuthForms";
import { getInviteByToken, getPerson } from "@/lib/org";
import { isExpired } from "@/lib/crypto";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = getInviteByToken(token);
  const person = invite ? getPerson(invite.personId) : null;

  let error: string | null = null;
  if (!invite || !person) error = "This invite link is invalid.";
  else if (invite.acceptedAt || person.userId) {
    error = "This invite has already been used. Sign in with your email and password.";
  } else if (!person.loginEnabled) {
    error = "Sign-in is disabled for this person. Ask your manager to enable login.";
  } else if (isExpired(invite.expiresAt)) {
    error = "This invite link has expired. Ask your manager or admin for a new link.";
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-[var(--line)] bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Join the org chart</h1>
        {error ? (
          <>
            <p className="mt-4 text-sm text-[var(--danger)]">{error}</p>
            <Link href="/login" className="mt-4 inline-block text-sm text-[var(--accent)] hover:underline">
              Go to sign in
            </Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-[var(--muted)]">
              You were invited as <strong>{person?.name}</strong> ({person?.titleName}).
              Your username is your email. Create a password for future sign-in.
            </p>
            <AcceptInviteForm token={token} email={invite?.email ?? ""} />
          </>
        )}
      </div>
    </main>
  );
}
