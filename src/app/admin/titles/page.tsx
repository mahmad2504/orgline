import {
  createTitleAction,
  deleteTitleAction,
  moveTitleAction,
  updateTitleAction,
} from "@/app/actions";
import { AppHeader } from "@/components/AppHeader";
import { requireAdmin } from "@/lib/guards";
import { listJobTitles } from "@/lib/org";

export default async function TitlesPage() {
  const user = await requireAdmin();
  const titles = listJobTitles();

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
          <form action={createTitleAction} className="mt-4 flex flex-col gap-3">
            <input
              name="name"
              required
              placeholder="e.g. Manager"
              className="rounded-md border border-[var(--line)] px-3 py-2"
            />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="canUpdateSubtree" />
              Can update subtree
            </label>
            <button
              type="submit"
              className="self-start rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)]"
            >
              Add title
            </button>
          </form>
        </section>

        <section className="flex flex-col gap-3">
          {titles.length === 0 ? (
            <p className="rounded-xl border border-[var(--line)] bg-white p-6 text-sm text-[var(--muted)]">
              No job titles yet.
            </p>
          ) : (
            titles.map((title, index) => (
              <div key={title.id} className="rounded-xl border border-[var(--line)] bg-white p-4">
                <form action={updateTitleAction} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={title.id} />
                  <input
                    name="name"
                    required
                    defaultValue={title.name}
                    className="rounded-md border border-[var(--line)] px-3 py-2"
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="canUpdateSubtree"
                      defaultChecked={title.canUpdateSubtree}
                    />
                    Can update subtree
                  </label>
                  <button
                    type="submit"
                    className="self-start rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm text-white hover:bg-[var(--accent-hover)]"
                  >
                    Save
                  </button>
                </form>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={moveTitleAction}>
                    <input type="hidden" name="id" value={title.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button
                      type="submit"
                      disabled={index === 0}
                      className="rounded-md border border-[var(--line)] px-3 py-1 text-sm disabled:opacity-40"
                    >
                      Up
                    </button>
                  </form>
                  <form action={moveTitleAction}>
                    <input type="hidden" name="id" value={title.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      disabled={index === titles.length - 1}
                      className="rounded-md border border-[var(--line)] px-3 py-1 text-sm disabled:opacity-40"
                    >
                      Down
                    </button>
                  </form>
                  <form action={deleteTitleAction}>
                    <input type="hidden" name="id" value={title.id} />
                    <button
                      type="submit"
                      className="rounded-md border border-[var(--danger)] px-3 py-1 text-sm text-[var(--danger)]"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            ))
          )}
        </section>
      </main>
    </>
  );
}
