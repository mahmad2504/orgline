import { AppHeader } from "@/components/AppHeader";
import { OrgChart } from "@/components/OrgChart";
import { requireUser } from "@/lib/guards";
import { getChartOverview } from "@/lib/org";

export default async function ChartPage() {
  const user = await requireUser();
  const tree = getChartOverview();

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-semibold">Company org chart</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {user.isAdmin
            ? "Search for a person, expand a team, or click a resource owner to manage their team."
            : "Search for a person, or expand a team to focus that chain of the chart."}
        </p>
        <div className="mt-8">
          {tree ? (
            <OrgChart key={tree.id} root={tree} canManageTeams={user.isAdmin} />
          ) : (
            <p className="rounded-xl border border-[var(--line)] bg-white p-6 text-[var(--muted)]">
              The chart is empty. An admin still needs to invite the root person.
            </p>
          )}
        </div>
      </main>
    </>
  );
}
