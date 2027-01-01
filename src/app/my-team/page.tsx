import { AppHeader } from "@/components/AppHeader";
import { SelfForm } from "@/components/TeamForms";
import {
  AddDirectReportSection,
  TeamReportsSection,
  teamPageHref,
} from "@/components/TeamPanel";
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

        <AddDirectReportSection titles={titles} />

        <TeamReportsSection
          reports={reports}
          titles={titles}
          managerName={person.name}
          baseUrl={baseUrl}
          manageTeamHref={(personId) => teamPageHref(personId, person.id, false)}
        />
      </main>
    </>
  );
}
