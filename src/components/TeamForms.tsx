"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import {
  addReportAction,
  inviteRootAction,
  removeSelfPhotoAction,
  setReportJobTitleAction,
  setReportLoginAction,
  updateSelfPhotoAction,
} from "@/app/actions";
import type { ActionState, JobTitle, PersonWithTitle } from "@/lib/types";
import { Avatar } from "./Avatar";
import { CopyLink } from "./CopyLink";
import { EmailAutocomplete } from "./EmailAutocomplete";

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
        </option>
      ))}
    </select>
  );
}

function Result({
  state,
  showInviteLink = false,
}: {
  state: ActionState;
  showInviteLink?: boolean;
}) {
  const inviteLink = showInviteLink ? state.link : undefined;

  return (
    <div className="flex flex-col gap-2">
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-[var(--accent)]">{state.message}</p> : null}
      {inviteLink ? <CopyLink link={inviteLink} label="Copy invite link" /> : null}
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
      <Result state={state} showInviteLink />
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
  photoUrl,
  reportCount,
}: {
  person: PersonWithTitle;
  photoUrl: string | null;
  reportCount: number;
}) {
  const [photoState, photoAction, photoPending] = useActionState(updateSelfPhotoAction, initial);
  const [removeState, removeAction, removePending] = useActionState(removeSelfPhotoAction, initial);
  const [menuOpen, setMenuOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const photoBusy = photoPending || removePending;

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [menuOpen]);

  function openPicker() {
    setMenuOpen(false);
    fileRef.current?.click();
  }

  function onAvatarClick() {
    if (photoBusy) return;
    if (person.photoPath) {
      setMenuOpen((open) => !open);
      return;
    }
    openPicker();
  }

  function onPhotoSelected(file: File | undefined) {
    if (!file) return;
    const formData = new FormData();
    formData.set("photo", file);
    startTransition(() => {
      photoAction(formData);
    });
    if (fileRef.current) fileRef.current.value = "";
  }

  function removePhoto() {
    setMenuOpen(false);
    startTransition(() => {
      removeAction(new FormData());
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={onAvatarClick}
            disabled={photoBusy}
            aria-label={person.photoPath ? "Change picture" : "Upload a picture"}
            className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:opacity-60"
          >
            <Avatar name={person.name} photoUrl={photoUrl} size={56} />
          </button>
          {menuOpen ? (
            <div className="absolute left-0 top-full z-10 mt-2 flex min-w-44 flex-col rounded-md border border-[var(--line)] bg-white py-1 shadow-sm">
              <button
                type="button"
                onClick={openPicker}
                className="px-3 py-2 text-left text-sm hover:bg-[var(--background)]"
              >
                Upload a picture
              </button>
              <button
                type="button"
                onClick={removePhoto}
                className="px-3 py-2 text-left text-sm text-[var(--danger)] hover:bg-[var(--background)]"
              >
                Remove picture
              </button>
            </div>
          ) : null}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => onPhotoSelected(event.target.files?.[0])}
          />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{person.name}</h2>
          <p className="text-sm text-[var(--muted)]">
            {person.titleName}
            {" · "}
            {`${reportCount} direct report${reportCount === 1 ? "" : "s"}`}
          </p>
        </div>
      </div>
      <Result state={photoState} />
      <Result state={removeState} />
    </div>
  );
}

export function AddReportForm({
  titles,
  managerId,
}: {
  titles: JobTitle[];
  managerId?: string;
}) {
  const [state, action, pending] = useActionState(addReportAction, initial);

  if (titles.length === 0) {
    return <p className="text-sm text-[var(--muted)]">No job titles are configured yet.</p>;
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      {managerId ? <input type="hidden" name="managerId" value={managerId} /> : null}
      <input name="name" required placeholder="Name" className="rounded-md border border-[var(--line)] px-3 py-2" />
      <EmailAutocomplete />
      <p className="text-sm text-[var(--muted)]">Email must be on the admin-approved list and unused on the chart.</p>
      <TitleSelect titles={titles} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="allowSignIn" defaultChecked />
        Allow this person to sign in
      </label>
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

export function ReportTitleSelect({
  personId,
  jobTitleId,
  titles,
  updaterOnly = false,
}: {
  personId: string;
  jobTitleId: string;
  titles: JobTitle[];
  updaterOnly?: boolean;
}) {
  const [state, action, pending] = useActionState(setReportJobTitleAction, initial);
  const [draft, setDraft] = useState<string | null>(null);
  const options = updaterOnly
    ? titles.filter((title) => title.canUpdateSubtree)
    : titles;
  const selected = state.error && !pending ? jobTitleId : (draft ?? jobTitleId);

  return (
    <form action={action} className="flex flex-col items-start gap-1">
      <input type="hidden" name="personId" value={personId} />
      <select
        name="jobTitleId"
        value={selected}
        disabled={pending || options.length === 0}
        aria-label="Job title"
        className="max-w-full rounded-md border border-[var(--line)] px-2 py-1 text-sm"
        onChange={(event) => {
          const nextTitleId = event.target.value;
          setDraft(nextTitleId);
          const formData = new FormData();
          formData.set("personId", personId);
          formData.set("jobTitleId", nextTitleId);
          startTransition(() => {
            action(formData);
          });
        }}
      >
        {options.map((title) => (
          <option key={title.id} value={title.id}>
            {title.name}
          </option>
        ))}
      </select>
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-[var(--accent)]">{state.message}</p> : null}
    </form>
  );
}

export function ReportLoginToggle({
  personId,
  loginEnabled,
}: {
  personId: string;
  loginEnabled: boolean;
}) {
  const [state, action, pending] = useActionState(setReportLoginAction, initial);
  const [checked, setChecked] = useState(loginEnabled);

  useEffect(() => {
    setChecked(loginEnabled);
  }, [loginEnabled]);

  useEffect(() => {
    if (state.error) setChecked(loginEnabled);
  }, [state.error, loginEnabled]);

  return (
    <form action={action} className="flex flex-col items-start gap-1 sm:items-end">
      <input type="hidden" name="personId" value={personId} />
      <label className="flex items-center gap-2 text-sm whitespace-nowrap">
        <input
          type="checkbox"
          name="allowSignIn"
          checked={checked}
          disabled={pending}
          onChange={(event) => {
            const nextChecked = event.target.checked;
            setChecked(nextChecked);
            const formData = new FormData();
            formData.set("personId", personId);
            if (nextChecked) formData.set("allowSignIn", "on");
            startTransition(() => {
              action(formData);
            });
          }}
        />
        Allow sign-in
      </label>
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-[var(--accent)]">{state.message}</p> : null}
    </form>
  );
}
