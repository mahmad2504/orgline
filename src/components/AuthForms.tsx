"use client";

import { useActionState } from "react";
import {
  acceptInviteAction,
  completeAdminCredentialsAction,
  loginAction,
  resetPasswordAction,
  setupAdminAction,
} from "@/app/actions";
import type { ActionState } from "@/lib/types";

const initial: ActionState = {};

function Field({
  label,
  name,
  type = "text",
  required = true,
  autoComplete,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  defaultValue?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        className="rounded-md border border-[var(--line)] px-3 py-2"
      />
    </label>
  );
}

export function SetupForm() {
  const [state, action, pending] = useActionState(setupAdminAction, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Name" name="name" autoComplete="name" />
      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field label="Username" name="username" autoComplete="username" />
      <Field label="Password" name="password" type="password" autoComplete="new-password" />
      <Field
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
      />
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Saving..." : "Create admin"}
      </button>
    </form>
  );
}

export function CompleteAdminForm() {
  const [state, action, pending] = useActionState(
    completeAdminCredentialsAction,
    initial,
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Username" name="username" autoComplete="username" />
      <Field label="Password" name="password" type="password" autoComplete="new-password" />
      <Field
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
      />
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save username and password"}
      </button>
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Email or username" name="username" autoComplete="username" />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
      />
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

export function AcceptInviteForm({
  token,
  email,
}: {
  token: string;
  email: string;
}) {
  const [state, action, pending] = useActionState(acceptInviteAction, initial);

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <p className="text-sm text-[var(--muted)]">
        Username: <strong>{email}</strong>
      </p>
      <Field label="Password" name="password" type="password" autoComplete="new-password" />
      <Field
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
      />
      <p className="text-sm text-[var(--muted)]">
        After you create this account, the invite link will stop working. Use your email and password to sign in later.
      </p>
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}

export function ResetPasswordForm({
  token,
  username,
}: {
  token: string;
  username: string | null;
}) {
  const [state, action, pending] = useActionState(resetPasswordAction, initial);

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      {username ? (
        <p className="text-sm text-[var(--muted)]">
          Username: <strong>{username}</strong>
        </p>
      ) : (
        <Field label="Username" name="username" autoComplete="username" />
      )}
      <Field label="New password" name="password" type="password" autoComplete="new-password" />
      <Field
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
      />
      {state.error ? <p className="text-sm text-[var(--danger)]">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save password"}
      </button>
    </form>
  );
}
