"use client";

import { useActionState } from "react";
import { createTitleAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const initial: ActionState = {};

export function AddTitleForm() {
  const [state, action, pending] = useActionState(createTitleAction, initial);

  return (
    <form action={action} className="flex flex-col gap-3">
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
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-[var(--accent)]">{state.message}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Adding..." : "Add title"}
      </button>
    </form>
  );
}
