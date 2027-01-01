import { AddEmailForm } from "@/components/AddEmailForm";
import { AppHeader } from "@/components/AppHeader";
import { EmailUploadForm } from "@/components/EmailUploadForm";
import { Pagination } from "@/components/Pagination";
import { RemoveEmailButton } from "@/components/RemoveEmailButton";
import { requireAdmin } from "@/lib/guards";
import { countAllowedEmails, listAllowedEmails } from "@/lib/emails";
import { parsePage, parseQuery } from "@/lib/paging";

export default async function EmailsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const user = await requireAdmin();
  const params = await searchParams;
  const q = parseQuery(params.q);
  const status = parseQuery(params.status) || "all";
  const emails = listAllowedEmails({ q, status, page: parsePage(params.page) });
  const approvedEmailCount = countAllowedEmails();

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">Approved emails</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Add approved emails one at a time, or upload the company email list. People can be added to the org chart only with an email from this list, and each email can belong to only one person. Unused emails can be removed from this list. An email that is already on the chart can be force removed, which also removes that person from the chart.
            </p>
          </div>
          {approvedEmailCount > 0 ? (
            <a
              href="/api/admin/emails"
              className="rounded-md border border-[var(--line)] px-4 py-2 text-sm hover:bg-[var(--background)]"
            >
              Download email list
            </a>
          ) : null}
        </div>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">Add email</h2>
          <div className="mt-4">
            <AddEmailForm />
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">Upload email list</h2>
          <div className="mt-4">
            <EmailUploadForm />
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <h2 className="text-lg font-semibold">Current list</h2>
          <form className="mt-4 flex flex-col gap-3 md:flex-row" method="get">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search email or name"
              className="flex-1 rounded-md border border-[var(--line)] px-3 py-2"
            />
            <select
              name="status"
              defaultValue={status}
              className="rounded-md border border-[var(--line)] px-3 py-2"
            >
              <option value="all">All emails</option>
              <option value="available">Available</option>
              <option value="on-chart">On chart</option>
            </select>
            <button
              type="submit"
              className="rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)]"
            >
              Filter
            </button>
          </form>

          {emails.total === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              {q || status !== "all"
                ? "No matching emails."
                : "No approved emails yet. Add an email or upload a list before inviting people to the chart."}
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-2">
              {emails.rows.map((row) => (
                <div
                  key={row.email}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
                >
                  <span>{row.email}</span>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[var(--muted)]">
                      {row.onChart ? `On chart · ${row.personName}` : "Available"}
                    </span>
                    <RemoveEmailButton
                      email={row.email}
                      onChart={row.onChart}
                      personName={row.personName}
                      reportCount={row.reportCount}
                      isRoot={row.isRoot}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4">
            <Pagination
              basePath="/admin/emails"
              params={{ q, status: status === "all" ? "" : status }}
              page={emails.page}
              pageCount={emails.pageCount}
              total={emails.total}
            />
          </div>
        </section>
      </main>
    </>
  );
}
