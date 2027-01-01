import { AppHeader } from "@/components/AppHeader";
import { OrgChart } from "@/components/OrgChart";
import { getPersonForUser } from "@/lib/auth";
import { requireUser } from "@/lib/guards";
import { getChartOverview, getChartOverviewForPerson } from "@/lib/org";

export default async function ChartPage() {
  const user = await requireUser();
  const person = getPersonForUser(user.id);
  const tree = user.isAdmin
    ? getChartOverview()
    : person
      ? getChartOverviewForPerson(person.id)
      : null;
  const ownPersonId = person?.canUpdateSubtree ? person.id : null;

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-semibold">
          {user.isAdmin ? "Company org chart" : "Your org chart"}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {user.isAdmin
            ? "Search for a person, expand a team, or click a resource owner to manage their team."
            : ownPersonId
              ? "Search for someone on your team, expand a team, or click a resource owner to manage their team."
              : "Search for someone on your team, or expand a team to focus that chain of the chart."}
        </p>
        <div className="mt-8">
          {tree ? (
            <OrgChart
              key={tree.id}
              root={tree}
              canManageTeams={user.isAdmin}
              ownPersonId={ownPersonId}
            />
          ) : (
            <p className="rounded-xl border border-[var(--line)] bg-white p-6 text-[var(--muted)]">
              {user.isAdmin
                ? "The chart is empty. An admin still needs to invite the root person."
                : "You are not on the org chart yet."}
            </p>
          )}
        </div>
      </main>
    </>
  );
}
