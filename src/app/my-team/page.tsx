import Link from "next/link";
import { deleteReportAction } from "@/app/actions";
import { AppHeader } from "@/components/AppHeader";
import { Avatar } from "@/components/Avatar";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { AddReportForm, ReportForm, SelfForm } from "@/components/TeamForms";
import { getBaseUrl } from "@/lib/auth";
import { requireUpdater } from "@/lib/guards";
import { listDirectReportsForTeam, listJobTitles } from "@/lib/org";
import { photoPublicUrl } from "@/lib/photos";

export default async function MyTeamPage({
  searchParams,
}: {
  searchParams: Promise<{ report?: string }>;
}) {
  const { user, person } = await requireUpdater();
  const { report: openReportId } = await searchParams;
  const titles = listJobTitles();
  const reports = listDirectReportsForTeam(person.id);
  const openReport = reports.find((report) => report.id === openReportId) ?? null;
  const baseUrl = await getBaseUrl();
  const inviteLink =
    openReport?.inviteToken ? `${baseUrl}/invite/${openReport.inviteToken}` : null;

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
        <div>
          <h1 className="text-2xl font-semibold">My team</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Update your details and your direct reports. Each person needs an email from the admin-approved list, and that email can appear only once on the chart. Copy the invite link and share it.
          </p>
        </div>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <div className="mb-4 flex items-center gap-3">
            <Avatar name={person.name} photoUrl={photoPublicUrl(person.id, person.photoPath)} size={32} />
            <div>
              <h2 className="text-lg font-semibold">Your details</h2>
              <p className="text-sm text-[var(--muted)]">{person.titleName}</p>
            </div>
          </div>
          <SelfForm person={person} titles={titles} />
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
              const expanded = openReport?.id === report.id;
              return (
                <div key={report.id} className="rounded-xl border border-[var(--line)] bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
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
                          {report.inviteAccepted
                            ? "Joined"
                            : report.inviteExpired
                              ? "Invite expired"
                              : "Invite pending"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={expanded ? "/my-team" : `/my-team?report=${report.id}`}
                        className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm hover:bg-[var(--background)]"
                      >
                        {expanded ? "Close" : "Edit"}
                      </Link>
                      <ConfirmDelete
                        action={deleteReportAction}
                        personId={report.id}
                        name={report.name}
                      />
                    </div>
                  </div>
                  {expanded ? (
                    <div className="mt-4">
                      <ReportForm person={report} titles={titles} inviteLink={inviteLink} />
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
