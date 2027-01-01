import Link from "next/link";
import { ResetPasswordForm } from "@/components/AuthForms";
import { consumePasswordReset } from "@/lib/auth";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  let error: string | null = null;
  let username: string | null = null;
  let name: string | null = null;

  try {
    const { user } = consumePasswordReset(token);
    username = user.username ?? (user.isAdmin ? null : user.email);
    name = user.name;
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "This reset link is invalid.";
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-[var(--line)] bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Reset password</h1>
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
              {name ? (
                <>
                  Set a new password for <strong>{name}</strong>. After you save it, this reset link will stop working.
                </>
              ) : (
                "Set a new password. After you save it, this reset link will stop working."
              )}
            </p>
            <ResetPasswordForm token={token} username={username} />
          </>
        )}
      </div>
    </main>
  );
}
