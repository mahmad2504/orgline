"use client";

import { useActionState } from "react";
import { addEmailAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const initial: ActionState = {};

export function AddEmailForm() {
  const [state, action, pending] = useActionState(addEmailAction, initial);

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="text-sm">
        Email
        <input
          name="email"
          type="email"
          required
          placeholder="name@company.com"
          className="mt-1 w-full rounded-md border border-[var(--line)] px-3 py-2"
        />
      </label>
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-[var(--accent)]">{state.message}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Adding..." : "Add email"}
      </button>
    </form>
  );
}
