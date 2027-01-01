import { deleteTitleAction, updateTitleAction } from "@/app/actions";
import { AddTitleForm } from "@/components/AddTitleForm";
import { AppHeader } from "@/components/AppHeader";
import { Pagination } from "@/components/Pagination";
import { requireAdmin } from "@/lib/guards";
import { countJobTitles, listJobTitlesPage } from "@/lib/org";
import { parsePage, parseQuery } from "@/lib/paging";

function FilterFields({
  q,
  status,
  page,
}: {
  q: string;
  status: string;
  page: number;
}) {
  return (
    <>
      <input type="hidden" name="q" value={q} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="page" value={String(page)} />
    </>
  );
}

export default async function TitlesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const user = await requireAdmin();
  const params = await searchParams;
  const q = parseQuery(params.q);
  const status = parseQuery(params.status) || "all";
  const titles = listJobTitlesPage({ q, status, page: parsePage(params.page) });
  const titleCount = countJobTitles();

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
        <div>
          <h1 className="text-2xl font-semibold">Job titles</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Configure titles before building the chart. Mark which titles can update a subtree. Forms load this list at runtime.
          </p>
        </div>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">Add title</h2>
          <div className="mt-4">
            <AddTitleForm />
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">Current list</h2>
          <form className="mt-4 flex flex-col gap-3 md:flex-row" method="get">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search title"
              className="flex-1 rounded-md border border-[var(--line)] px-3 py-2"
            />
            <select
              name="status"
              defaultValue={status}
              className="rounded-md border border-[var(--line)] px-3 py-2"
            >
              <option value="all">All titles</option>
              <option value="updater">Can update subtree</option>
              <option value="view-only">View only</option>
            </select>
            <button
              type="submit"
              className="rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)]"
            >
              Filter
            </button>
          </form>

          {titles.total === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              {titleCount === 0 ? "No job titles yet." : "No matching titles."}
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[var(--muted)]">
                    <th className="py-2 pr-3 font-medium">Title</th>
                    <th className="w-36 py-2 pr-3 font-medium">Can update subtree</th>
                    <th className="w-36 py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {titles.rows.map((title) => {
                    const formId = `title-${title.id}`;
                    return (
                      <tr key={title.id} className="border-b border-[var(--line)] align-middle">
                        <td className="py-2 pr-3">
                          <form id={formId} action={updateTitleAction}>
                            <input type="hidden" name="id" value={title.id} />
                            <FilterFields q={q} status={status} page={titles.page} />
                            <input
                              name="name"
                              required
                              defaultValue={title.name}
                              aria-label="Job title"
                              className="w-full min-w-0 rounded-md border border-[var(--line)] px-2 py-1.5"
                            />
                          </form>
                        </td>
                        <td className="py-2 pr-3">
                          <input
                            form={formId}
                            type="checkbox"
                            name="canUpdateSubtree"
                            defaultChecked={title.canUpdateSubtree}
                            aria-label={`Can update subtree for ${title.name}`}
                          />
                        </td>
                        <td className="py-2">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <button
                              form={formId}
                              type="submit"
                              className="rounded-md bg-[var(--accent)] px-3 py-1 text-sm text-white hover:bg-[var(--accent-hover)]"
                            >
                              Save
                            </button>
                            <form action={deleteTitleAction}>
                              <input type="hidden" name="id" value={title.id} />
                              <FilterFields q={q} status={status} page={titles.page} />
                              <button
                                type="submit"
                                className="rounded-md border border-[var(--danger)] px-3 py-1 text-sm text-[var(--danger)]"
                              >
                                Delete
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4">
            <Pagination
              basePath="/admin/titles"
              params={{ q, status: status === "all" ? "" : status }}
              page={titles.page}
              pageCount={titles.pageCount}
              total={titles.total}
            />
          </div>
        </section>
      </main>
    </>
  );
}
