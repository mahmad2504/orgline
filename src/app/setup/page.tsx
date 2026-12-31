import { redirect } from "next/navigation";
import { CompleteAdminForm, SetupForm } from "@/components/AuthForms";
import { adminNeedsCredentials, hasAdmin } from "@/lib/auth";

export default function SetupPage() {
  const needsCredentials = adminNeedsCredentials();
  if (hasAdmin() && !needsCredentials) redirect("/login");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-[var(--line)] bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">
          {needsCredentials ? "Finish admin sign-in" : "Set up Org Chart"}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {needsCredentials
            ? "Create a username and password for the admin account. Invite links will no longer be used to sign in."
            : "Create the admin account. You will configure job titles and invite the first person on the chart."}
        </p>
        <div className="mt-6">
          {needsCredentials ? <CompleteAdminForm /> : <SetupForm />}
        </div>
      </div>
    </main>
  );
}
