import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { adminNeedsCredentials, getCurrentUser, hasAdmin } from "@/lib/auth";

export default async function LoginPage() {
  if (!hasAdmin() || adminNeedsCredentials()) redirect("/setup");
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-[var(--line)] bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Sign in with your email and the password you created from your invite link. Admin signs in with a username. If you forgot your password, ask an admin for a reset link.
        </p>
        <div className="mt-6">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
