import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  AddDirectReportSection,
  ManageTeamHeader,
  TeamReportsSection,
  teamPageHref,
} from "@/components/TeamPanel";
import { getBaseUrl } from "@/lib/auth";
import { requireAdmin } from "@/lib/guards";
import { getPerson, listDirectReportsForTeam, listJobTitles } from "@/lib/org";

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
            Add direct reports, change job title or sign-in, or remove people for this resource owner.
          </p>
        </div>

        <ManageTeamHeader person={person} reportCount={reports.length} />
        <AddDirectReportSection titles={titles} managerId={person.id} />
        <TeamReportsSection
          reports={reports}
          titles={titles}
          managerName={person.name}
          baseUrl={baseUrl}
          manageTeamHref={(reportId) => teamPageHref(reportId, null, true)}
        />
      </main>
    </>
  );
}
