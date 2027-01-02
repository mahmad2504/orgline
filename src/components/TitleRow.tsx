"use client";

import { useState } from "react";
import { deleteTitleAction, updateTitleAction } from "@/app/actions";
import type { JobTitle } from "@/lib/types";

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

export function TitleRow({
  title,
  q,
  status,
  page,
}: {
  title: JobTitle;
  q: string;
  status: string;
  page: number;
}) {
  const formId = `title-${title.id}`;
  const [name, setName] = useState(title.name);
  const [canUpdateSubtree, setCanUpdateSubtree] = useState(title.canUpdateSubtree);
  const dirty = name !== title.name || canUpdateSubtree !== title.canUpdateSubtree;

  return (
    <tr className="border-b border-[var(--line)] align-middle">
      <td className="py-2 pr-3">
        <form id={formId} action={updateTitleAction}>
          <input type="hidden" name="id" value={title.id} />
          <FilterFields q={q} status={status} page={page} />
          <input
            name="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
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
          checked={canUpdateSubtree}
          onChange={(event) => setCanUpdateSubtree(event.target.checked)}
          aria-label={`Can update subtree for ${title.name}`}
        />
      </td>
      <td className="py-2">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            form={formId}
            type="submit"
            className={
              dirty
                ? "rounded-md bg-[var(--unsaved)] px-3 py-1 text-sm text-white hover:bg-[var(--unsaved-hover)]"
                : "rounded-md bg-[var(--accent)] px-3 py-1 text-sm text-white hover:bg-[var(--accent-hover)]"
            }
          >
            Save
          </button>
          <form action={deleteTitleAction}>
            <input type="hidden" name="id" value={title.id} />
            <FilterFields q={q} status={status} page={page} />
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
}
