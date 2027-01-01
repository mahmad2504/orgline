"use client";

import { useActionState } from "react";
import { removeEmailAction } from "@/app/actions";
import type { ActionState } from "@/lib/types";

const initial: ActionState = {};

function confirmMessage({
  email,
  onChart,
  personName,
  reportCount,
  isRoot,
}: {
  email: string;
  onChart: boolean;
  personName: string | null;
  reportCount: number;
  isRoot: boolean;
}) {
  if (!onChart) {
    return `Remove ${email} from the approved email list?`;
  }
  if (isRoot) {
    return `Force remove ${email}? ${personName ?? "The root person"} and everyone on the chart will be removed.`;
  }
  if (reportCount > 0) {
    return `Force remove ${email}? ${personName ?? "This person"} and everyone in their subtree will be removed from the chart.`;
  }
  return `Force remove ${email}? ${personName ?? "This person"} will also be removed from the chart.`;
}

export function RemoveEmailButton({
  email,
  onChart,
  personName,
  reportCount,
  isRoot,
}: {
  email: string;
  onChart: boolean;
  personName: string | null;
  reportCount: number;
  isRoot: boolean;
}) {
  const [state, action, pending] = useActionState(removeEmailAction, initial);

  return (
    <form
      action={action}
      className="flex flex-col items-end gap-1"
      onSubmit={(event) => {
        if (
          !window.confirm(
            confirmMessage({ email, onChart, personName, reportCount, isRoot }),
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="email" value={email} />
      <button
        type="submit"
        disabled={pending}
        title={onChart ? `Force remove ${email}` : `Remove ${email}`}
        className="rounded-md border border-[var(--danger)] px-2 py-0.5 text-xs text-[var(--danger)] hover:bg-[var(--danger-soft)] disabled:opacity-40"
      >
        {pending ? "Removing..." : onChart ? "Force remove" : "Remove"}
      </button>
      {state.error ? <p className="text-xs text-[var(--danger)]">{state.error}</p> : null}
    </form>
  );
}
