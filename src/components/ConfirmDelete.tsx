"use client";

export function ConfirmDelete({
  action,
  personId,
  name,
}: {
  action: (formData: FormData) => Promise<void>;
  personId: string;
  name: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Remove ${name} and everyone in their subtree from the chart?`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="personId" value={personId} />
      <button
        type="submit"
        className="rounded-md border border-[var(--danger)] px-3 py-1.5 text-sm text-[var(--danger)] hover:bg-[var(--danger-soft)]"
      >
        Remove
      </button>
    </form>
  );
}
