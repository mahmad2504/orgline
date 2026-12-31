import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteReportAction } from "@/app/actions";
import { AppHeader } from "@/components/AppHeader";
import { Avatar } from "@/components/Avatar";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { InviteEmail } from "@/components/InviteEmail";
import { AddReportForm, ReportLoginToggle } from "@/components/TeamForms";
import { getBaseUrl } from "@/lib/auth";
import { requireAdmin } from "@/lib/guards";
import { getPerson, listDirectReportsForTeam, listJobTitles } from "@/lib/org";
import { photoPublicUrl } from "@/lib/photos";

export default async function AdminTeamPage({
  params,
}: {
  params: Promise<{ personId: string }>;
}) {
  const user = await requireAdmin();
  const { personId } = await params;
  const person = getPerson(personId);
  if (!person?.canUpdateSubtree) redirect("/admin");

  const titles = listJobTitles();
  const reports = listDirectReportsForTeam(person.id);
  const manager = person.managerId ? getPerson(person.managerId) : null;
  const baseUrl = await getBaseUrl();

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
        <div>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link href="/admin" className="text-[var(--accent)] hover:underline">
              Back to admin
            </Link>
            <Link href="/chart" className="text-[var(--accent)] hover:underline">
              Back to chart
            </Link>
          </div>
          <h1 className="mt-2 text-2xl font-semibold">Manage team</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Add direct reports, change sign-in, or remove people for this resource owner.
          </p>
        </div>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <div className="flex items-center gap-3">
            <Avatar
              name={person.name}
              photoUrl={photoPublicUrl(person.id, person.photoPath)}
              size={56}
            />
            <div>
              <h2 className="text-lg font-semibold">{person.name}</h2>
              <p className="text-sm text-[var(--muted)]">
                {person.titleName}
                {" · "}
                {person.email}
                {" · "}
                {`${reports.length} direct report${reports.length === 1 ? "" : "s"}`}
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {manager ? (
                  <>
                    Reports to{" "}
                    {manager.canUpdateSubtree ? (
                      <Link
                        href={`/admin/team/${manager.id}`}
                        className="text-[var(--accent)] hover:underline"
                      >
                        {manager.name}
                      </Link>
                    ) : (
                      manager.name
                    )}
                    {" · "}
                    {manager.titleName}
                  </>
                ) : (
                  "Top of the chart"
                )}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">Add a direct report</h2>
          <div className="mt-4">
            <AddReportForm titles={titles} managerId={person.id} />
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Direct reports</h2>
          {reports.length === 0 ? (
            <p className="rounded-xl border border-[var(--line)] bg-white p-6 text-sm text-[var(--muted)]">
              No direct reports yet.
            </p>
          ) : (
            reports.map((report) => {
              const inviteLink =
                report.loginEnabled && report.inviteToken
                  ? `${baseUrl}/invite/${report.inviteToken}`
                  : null;
              return (
                <div key={report.id} className="rounded-xl border border-[var(--line)] bg-white p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={report.name}
                        photoUrl={photoPublicUrl(report.id, report.photoPath)}
                        size={28}
                      />
                      <div>
                        <div className="font-medium">{report.name}</div>
                        <div className="text-sm text-[var(--muted)]">
                          {report.titleName}
                          {" · "}
                          {report.email}
                          {" · "}
                          {!report.loginEnabled
                            ? "Login disabled"
                            : report.inviteAccepted
                              ? "Joined"
                              : report.inviteExpired
                                ? "Invite expired"
                                : "Invite pending"}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <ReportLoginToggle
                        key={`${report.id}-${report.loginEnabled}`}
                        personId={report.id}
                        loginEnabled={report.loginEnabled}
                      />
                      <ConfirmDelete
                        action={deleteReportAction}
                        personId={report.id}
                        name={report.name}
                      />
                    </div>
                  </div>
                  {inviteLink ? (
                    <div className="mt-2">
                      <InviteEmail
                        inviteeName={report.name}
                        inviteeEmail={report.email}
                        managerName={person.name}
                        inviteLink={inviteLink}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </section>
      </main>
    </>
  );
}
