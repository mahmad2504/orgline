import { deleteReportAction } from "@/app/actions";
import { AppHeader } from "@/components/AppHeader";
import { Avatar } from "@/components/Avatar";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { InviteEmail } from "@/components/InviteEmail";
import { AddReportForm, ReportLoginToggle, ReportTitleSelect, SelfForm } from "@/components/TeamForms";
import { getBaseUrl } from "@/lib/auth";
import { requireUpdater } from "@/lib/guards";
import { listDirectReportsForTeam, listJobTitles } from "@/lib/org";
import { photoPublicUrl } from "@/lib/photos";

export default async function MyTeamPage() {
  const { user, person } = await requireUpdater();
  const titles = listJobTitles();
  const reports = listDirectReportsForTeam(person.id);
  const baseUrl = await getBaseUrl();

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <SelfForm
            person={person}
            photoUrl={photoPublicUrl(person.id, person.photoPath)}
            reportCount={reports.length}
          />
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">Add a direct report</h2>
          <div className="mt-4">
            <AddReportForm titles={titles} />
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
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
                          <ReportTitleSelect
                            key={`${report.id}-${report.jobTitleId}`}
                            personId={report.id}
                            jobTitleId={report.jobTitleId}
                            titles={titles}
                          />
                          <span>
                            {report.email}
                            {" · "}
                            {!report.loginEnabled
                              ? "Login disabled"
                              : report.inviteAccepted
                                ? "Joined"
                                : report.inviteExpired
                                  ? "Invite expired"
                                  : "Invite pending"}
                          </span>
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
