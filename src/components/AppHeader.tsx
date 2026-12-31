import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { getPersonForUser } from "@/lib/auth";
import type { User } from "@/lib/types";

export function AppHeader({ user }: { user: User }) {
  const person = getPersonForUser(user.id);
  const canUpdate = Boolean(person?.canUpdateSubtree);

  return (
    <header className="border-b border-[var(--line)] bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/chart" className="text-lg font-semibold text-[var(--accent)]">
          Org Chart
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-sm">
          <Link href="/chart" className="text-[var(--foreground)] hover:underline">
            Chart
          </Link>
          {canUpdate ? (
            <Link href="/my-team" className="text-[var(--foreground)] hover:underline">
              My team
            </Link>
          ) : null}
          {user.isAdmin ? (
            <>
              <Link href="/admin" className="text-[var(--foreground)] hover:underline">
                Admin
              </Link>
              <Link href="/admin/titles" className="text-[var(--foreground)] hover:underline">
                Job titles
              </Link>
              <Link href="/admin/emails" className="text-[var(--foreground)] hover:underline">
                Emails
              </Link>
            </>
          ) : null}
          <span className="text-[var(--muted)]">{user.username ?? user.email}</span>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-md border border-[var(--line)] px-3 py-1 hover:bg-[var(--background)]"
            >
              Sign out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
