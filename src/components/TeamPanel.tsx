import Link from "next/link";
import { deleteReportAction } from "@/app/actions";
import { Avatar } from "@/components/Avatar";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { InviteEmail } from "@/components/InviteEmail";
import { AddReportForm, ReportLoginToggle, ReportTitleSelect } from "@/components/TeamForms";
import { photoPublicUrl } from "@/lib/photos";
import type { JobTitle, PersonWithTitle, TeamReport } from "@/lib/types";

export function teamPageHref(personId: string, actorPersonId: string | null, isAdmin: boolean) {
  if (isAdmin) return `/admin/team/${personId}`;
  if (actorPersonId && personId === actorPersonId) return "/my-team";
  return `/my-team/${personId}`;
}

export function ManageTeamHeader({
  person,
  reportCount,
}: {
  person: PersonWithTitle;
  reportCount: number;
}) {
  return (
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
            {`${reportCount} direct report${reportCount === 1 ? "" : "s"}`}
          </p>
        </div>
      </div>
    </section>
  );
}

export function AddDirectReportSection({
  titles,
  managerId,
}: {
  titles: JobTitle[];
  managerId?: string;
}) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
      <h2 className="text-lg font-semibold">Add a direct report</h2>
      <div className="mt-4">
        <AddReportForm titles={titles} managerId={managerId} />
      </div>
    </section>
  );
}

export function TeamReportsSection({
  reports,
  titles,
  managerName,
  baseUrl,
  manageTeamHref,
}: {
  reports: TeamReport[];
  titles: JobTitle[];
  managerName: string;
  baseUrl: string;
  manageTeamHref: (personId: string) => string;
}) {
  return (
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
                    {report.canUpdateSubtree ? (
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                        <span className="text-[var(--muted)]">
                          {report.reportCount > 0
                            ? `${report.reportCount} direct report${report.reportCount === 1 ? "" : "s"}`
                            : "Subtree not started"}
                        </span>
                        <Link
                          href={manageTeamHref(report.id)}
                          className="text-[var(--accent)] hover:underline"
                        >
                          Manage team
                        </Link>
                      </div>
                    ) : null}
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
                    managerName={managerName}
                    inviteLink={inviteLink}
                  />
                </div>
              ) : null}
            </div>
          );
        })
      )}
    </section>
  );
}
