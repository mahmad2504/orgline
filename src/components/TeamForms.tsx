"use client";

import { useActionState } from "react";
import {
  addReportAction,
  inviteRootAction,
  updateReportAction,
  updateSelfAction,
} from "@/app/actions";
import type { ActionState, JobTitle, PersonWithTitle } from "@/lib/types";
import { CopyLink } from "./CopyLink";

const initial: ActionState = {};

function TitleSelect({
  titles,
  defaultValue,
  updaterOnly = false,
}: {
  titles: JobTitle[];
  defaultValue?: string;
  updaterOnly?: boolean;
}) {
  const options = updaterOnly
    ? titles.filter((title) => title.canUpdateSubtree)
    : titles;

  return (
    <select
      name="jobTitleId"
      required
      defaultValue={defaultValue ?? ""}
      className="rounded-md border border-[var(--line)] px-3 py-2"
    >
      <option value="" disabled>
        Select a job title
      </option>
      {options.map((title) => (
        <option key={title.id} value={title.id}>
          {title.name}
          {title.canUpdateSubtree ? " · can update" : ""}
        </option>
      ))}
    </select>
  );
}

function Result({ state }: { state: ActionState }) {
  return (
    <div className="flex flex-col gap-2">
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-[var(--accent)]">{state.message}</p> : null}
      {state.link ? <CopyLink link={state.link} label="Copy invite link" /> : null}
    </div>
  );
}

export function InviteRootForm({ titles }: { titles: JobTitle[] }) {
  const [state, action, pending] = useActionState(inviteRootAction, initial);
  const updaterTitles = titles.filter((title) => title.canUpdateSubtree);

  if (titles.length === 0) {
    return <p className="text-sm text-[var(--muted)]">Configure job titles before inviting the root person.</p>;
  }
  if (updaterTitles.length === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">
        Mark at least one job title as able to update a subtree before inviting the root person.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="name" required placeholder="Name" className="rounded-md border border-[var(--line)] px-3 py-2" />
      <input name="email" type="email" required placeholder="Email" className="rounded-md border border-[var(--line)] px-3 py-2" />
      <p className="text-sm text-[var(--muted)]">Email must be on the admin-approved list and unused on the chart.</p>
      <TitleSelect titles={titles} updaterOnly />
      <label className="text-sm">
        Picture (optional)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" />
      </label>
      <Result state={state} />
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Inviting..." : "Invite root person"}
      </button>
    </form>
  );
}

export function SelfForm({
  person,
  titles,
}: {
  person: PersonWithTitle;
  titles: JobTitle[];
}) {
  const [state, action, pending] = useActionState(updateSelfAction, initial);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="name" required defaultValue={person.name} className="rounded-md border border-[var(--line)] px-3 py-2" />
      <TitleSelect titles={titles} defaultValue={person.jobTitleId} />
      <label className="text-sm">
        Picture (optional)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" />
      </label>
      {person.photoPath ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="removePhoto" />
          Remove current picture
        </label>
      ) : null}
      <Result state={state} />
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save my details"}
      </button>
    </form>
  );
}

export function AddReportForm({ titles }: { titles: JobTitle[] }) {
  const [state, action, pending] = useActionState(addReportAction, initial);

  if (titles.length === 0) {
    return <p className="text-sm text-[var(--muted)]">No job titles are configured yet.</p>;
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="name" required placeholder="Name" className="rounded-md border border-[var(--line)] px-3 py-2" />
      <input name="email" type="email" required placeholder="Email" className="rounded-md border border-[var(--line)] px-3 py-2" />
      <p className="text-sm text-[var(--muted)]">Email must be on the admin-approved list and unused on the chart.</p>
      <TitleSelect titles={titles} />
      <label className="text-sm">
        Picture (optional)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" />
      </label>
      <Result state={state} />
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Adding..." : "Add direct report"}
      </button>
    </form>
  );
}

export function ReportForm({
  person,
  titles,
  inviteLink,
}: {
  person: PersonWithTitle;
  titles: JobTitle[];
  inviteLink: string | null;
}) {
  const [state, action, pending] = useActionState(updateReportAction, initial);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--line)] bg-white p-4">
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="personId" value={person.id} />
        <input name="name" required defaultValue={person.name} className="rounded-md border border-[var(--line)] px-3 py-2" />
        <input
          name="email"
          type="email"
          required
          defaultValue={person.email}
          placeholder="Email"
          disabled={Boolean(person.userId)}
          className="rounded-md border border-[var(--line)] px-3 py-2 disabled:bg-[var(--background)]"
        />
        {person.userId ? <input type="hidden" name="email" value={person.email} /> : null}
        <TitleSelect titles={titles} defaultValue={person.jobTitleId} />
        <label className="text-sm">
          Picture (optional)
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" />
        </label>
        {person.photoPath ? (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="removePhoto" />
            Remove current picture
          </label>
        ) : null}
        <Result state={state} />
        <button
          type="submit"
          disabled={pending}
          className="self-start rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
          {pending ? "Saving..." : "Save report"}
        </button>
      </form>
      {inviteLink ? <CopyLink link={inviteLink} label="Copy invite link" /> : null}
    </div>
  );
}
