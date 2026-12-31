import Link from "next/link";

function hrefFor(basePath: string, params: Record<string, string>, page: number) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Pagination({
  basePath,
  params,
  page,
  pageCount,
  total,
}: {
  basePath: string;
  params: Record<string, string>;
  page: number;
  pageCount: number;
  total: number;
}) {
  if (total === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-[var(--muted)]">
        Page {page} of {pageCount} · {total} result{total === 1 ? "" : "s"}
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link
            href={hrefFor(basePath, params, page - 1)}
            className="rounded-md border border-[var(--line)] px-3 py-1.5 hover:bg-[var(--background)]"
          >
            Previous
          </Link>
        ) : (
          <span className="rounded-md border border-[var(--line)] px-3 py-1.5 opacity-40">
            Previous
          </span>
        )}
        {page < pageCount ? (
          <Link
            href={hrefFor(basePath, params, page + 1)}
            className="rounded-md border border-[var(--line)] px-3 py-1.5 hover:bg-[var(--background)]"
          >
            Next
          </Link>
        ) : (
          <span className="rounded-md border border-[var(--line)] px-3 py-1.5 opacity-40">
            Next
          </span>
        )}
      </div>
    </div>
  );
}
