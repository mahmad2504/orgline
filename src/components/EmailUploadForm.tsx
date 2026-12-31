"use client";

import { useActionState } from "react";
import { uploadEmailListAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const initial: ActionState = {};

export function EmailUploadForm() {
  const [state, action, pending] = useActionState(uploadEmailListAction, initial);

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="text-sm">
        CSV or TXT file
        <input
          name="emailList"
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          required
          className="mt-1 block w-full text-sm"
        />
      </label>
      <p className="text-sm text-[var(--muted)]">
        One email per line, or a CSV that includes email addresses. New uploads add to the current list.
      </p>
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-[var(--accent)]">{state.message}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Uploading..." : "Upload email list"}
      </button>
    </form>
  );
}
