import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { CopyLink } from "@/components/CopyLink";
import { InviteRootForm, ReportTitleSelect } from "@/components/TeamForms";
import { Pagination } from "@/components/Pagination";
import { createPasswordResetAction, refreshInviteAction } from "@/app/actions";
import { getBaseUrl } from "@/lib/auth";
import { requireAdmin } from "@/lib/guards";
import { countAllowedEmails } from "@/lib/emails";
import { parsePage, parseQuery } from "@/lib/paging";
import { getRootPerson, listAdminPeople, listJobTitles } from "@/lib/org";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const user = await requireAdmin();
  const params = await searchParams;
  const q = parseQuery(params.q);
  const status = parseQuery(params.status) || "all";
  const titles = listJobTitles();
  const root = getRootPerson();
  const people = listAdminPeople({ q, status, page: parsePage(params.page) });
  const approvedEmailCount = countAllowedEmails();
  const baseUrl = await getBaseUrl();

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
        <div>
          <h1 className="text-2xl font-semibold">Admin</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Upload the approved email list, invite the root person, manage any updater&apos;s team, then copy invite or password-reset links for people on the chart.
          </p>
        </div>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">Approved emails</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {approvedEmailCount === 0
              ? "Add approved emails before inviting anyone to the chart."
              : `${approvedEmailCount} approved email${approvedEmailCount === 1 ? "" : "s"} can be used on the chart.`}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <a href="/admin/emails" className="text-sm text-[var(--accent)] hover:underline">
              Manage email list
            </a>
            {approvedEmailCount > 0 ? (
              <a href="/api/admin/emails" className="text-sm text-[var(--accent)] hover:underline">
                Download email list
              </a>
            ) : null}
          </div>
        </section>

        {!root ? (
          <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
            <h2 className="text-lg font-semibold">Invite root person</h2>
            <div className="mt-4 max-w-md">
              <InviteRootForm titles={titles} />
            </div>
          </section>
        ) : (
          <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
            <h2 className="text-lg font-semibold">Root person</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span>{root.name}</span>
              <ReportTitleSelect
                key={`${root.id}-${root.jobTitleId}`}
                personId={root.id}
                jobTitleId={root.jobTitleId}
                titles={titles}
                updaterOnly
              />
              <span>{root.email}</span>
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">People, invites, and password resets</h2>
          <form className="mt-4 flex flex-col gap-3 md:flex-row" method="get">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search name or email"
              className="flex-1 rounded-md border border-[var(--line)] px-3 py-2"
            />
            <select
              name="status"
              defaultValue={status}
              className="rounded-md border border-[var(--line)] px-3 py-2"
            >
              <option value="all">All statuses</option>
              <option value="pending">Invite pending</option>
              <option value="expired">Invite expired</option>
              <option value="joined">Joined</option>
            </select>
            <button
              type="submit"
              className="rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)]"
            >
              Filter
            </button>
          </form>

          {people.rows.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">No matching people.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[var(--muted)]">
                    <th className="py-2 pr-3 font-medium">Person</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 pr-3 font-medium">Team</th>
                    <th className="py-2 font-medium">Access</th>
                  </tr>
                </thead>
                <tbody>
                  {people.rows.map((person) => (
                    <tr key={person.id} className="border-b border-[var(--line)] align-top">
                      <td className="py-3 pr-3">
                        <div className="font-semibold">{person.name}</div>
                        <div className="text-[var(--muted)]">
                          {person.titleName} · {person.email}
                          {person.username && person.username !== person.email
                            ? ` · ${person.username}`
                            : ""}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        {!person.loginEnabled
                          ? "Login disabled"
                          : person.inviteAccepted
                            ? person.hasCredentials
                              ? "Joined"
                              : "Joined · password needed"
                            : person.inviteExpired
                              ? "Invite expired"
                              : "Invite pending"}
                      </td>
                      <td className="py-3 pr-3">
                        {person.canUpdateSubtree ? (
                          <div className="flex flex-col gap-1">
                            <span>
                              {person.reportCount > 0
                                ? `${person.reportCount} direct report${person.reportCount === 1 ? "" : "s"}`
                                : "Subtree not started"}
                            </span>
                            <Link
                              href={`/admin/team/${person.id}`}
                              className="text-[var(--accent)] hover:underline"
                            >
                              Manage team
                            </Link>
                          </div>
                        ) : (
                          "View only"
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-col gap-2">
                          {!person.loginEnabled ? (
                            <p className="text-sm text-[var(--muted)]">
                              Sign-in is disabled by the resource owner.
                            </p>
                          ) : !person.inviteAccepted ? (
                            <form action={refreshInviteAction}>
                              <input type="hidden" name="personId" value={person.id} />
                              <button
                                type="submit"
                                className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm hover:bg-[var(--background)]"
                              >
                                New invite link
                              </button>
                            </form>
                          ) : (
                            <form action={createPasswordResetAction}>
                              <input type="hidden" name="personId" value={person.id} />
                              <button
                                type="submit"
                                className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm hover:bg-[var(--background)]"
                              >
                                New password reset link
                              </button>
                            </form>
                          )}
                          {person.loginEnabled && person.inviteToken && !person.inviteExpired ? (
                            <CopyLink
                              link={`${baseUrl}/invite/${person.inviteToken}`}
                              label="Copy invite link"
                            />
                          ) : null}
                          {person.loginEnabled && person.resetToken ? (
                            <CopyLink
                              link={`${baseUrl}/reset/${person.resetToken}`}
                              label="Copy reset link"
                            />
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4">
            <Pagination
              basePath="/admin"
              params={{ q, status: status === "all" ? "" : status }}
              page={people.page}
              pageCount={people.pageCount}
              total={people.total}
            />
          </div>
        </section>
      </main>
    </>
  );
}
