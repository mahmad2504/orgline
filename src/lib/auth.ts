import { cookies, headers } from "next/headers";
import { getDb } from "./db";
import {
  addDays,
  hashPassword,
  hashToken,
  isExpired,
  isValidPassword,
  isValidUsername,
  newId,
  newToken,
  normalizeEmail,
  normalizeUsername,
  verifyPassword,
} from "./crypto";
import type { PersonWithTitle, User } from "./types";

const SESSION_COOKIE = "orgchart_session";

type UserRow = {
  id: string;
  email: string;
  name: string;
  username: string | null;
  passwordHash: string | null;
  isAdmin: number;
};

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    username: row.username,
    isAdmin: Boolean(row.isAdmin),
  };
}

const USER_SELECT = "SELECT id, email, name, username, passwordHash, isAdmin FROM users";

export function hasAdmin() {
  const row = getDb()
    .prepare("SELECT id FROM users WHERE isAdmin = 1 LIMIT 1")
    .get() as { id: string } | undefined;
  return Boolean(row);
}

export function adminNeedsCredentials() {
  const row = getDb()
    .prepare(
      "SELECT id FROM users WHERE isAdmin = 1 AND (username IS NULL OR passwordHash IS NULL) LIMIT 1",
    )
    .get() as { id: string } | undefined;
  return Boolean(row);
}

export function getAdminUser() {
  const row = getDb()
    .prepare(`${USER_SELECT} WHERE isAdmin = 1 LIMIT 1`)
    .get() as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function getUserByEmail(email: string) {
  const row = getDb()
    .prepare(`${USER_SELECT} WHERE email = ?`)
    .get(normalizeEmail(email)) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function getUserByUsername(username: string) {
  const row = getDb()
    .prepare(`${USER_SELECT} WHERE username = ?`)
    .get(normalizeUsername(username)) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function getUserById(id: string) {
  const row = getDb()
    .prepare(`${USER_SELECT} WHERE id = ?`)
    .get(id) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

function getUserRowById(id: string) {
  return (
    (getDb().prepare(`${USER_SELECT} WHERE id = ?`).get(id) as UserRow | undefined) ??
    null
  );
}

export function usernameTaken(username: string, exceptUserId?: string) {
  const row = getDb()
    .prepare("SELECT id FROM users WHERE username = ?")
    .get(normalizeUsername(username)) as { id: string } | undefined;
  return Boolean(row && row.id !== exceptUserId);
}

export function parseUsername(username: string) {
  const normalized = normalizeUsername(username);
  if (!isValidUsername(normalized)) {
    throw new Error("Username must be 3-32 characters and use only letters, numbers, or underscores.");
  }
  return normalized;
}

export function parsePassword(password: string, confirmPassword?: string) {
  if (!isValidPassword(password)) {
    throw new Error("Password must be at least 8 characters.");
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new Error("Passwords do not match.");
  }
  return password;
}

export function userHasCredentials(userId: string) {
  const row = getUserRowById(userId);
  return Boolean(row?.username && row.passwordHash);
}

export async function getBaseUrl() {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function createSession(userId: string) {
  const token = newToken();
  getDb()
    .prepare(
      "INSERT INTO sessions (id, tokenHash, userId, expiresAt) VALUES (?, ?, ?, ?)",
    )
    .run(newId(), hashToken(token), userId, addDays(30));

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    getDb()
      .prepare("DELETE FROM sessions WHERE tokenHash = ?")
      .run(hashToken(token));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export function clearUserSessions(userId: string) {
  getDb().prepare("DELETE FROM sessions WHERE userId = ?").run(userId);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = getDb()
    .prepare(
      `SELECT users.id, users.email, users.name, users.username, users.passwordHash, users.isAdmin, sessions.expiresAt
       FROM sessions
       JOIN users ON users.id = sessions.userId
       WHERE sessions.tokenHash = ?`,
    )
    .get(hashToken(token)) as (UserRow & { expiresAt: string }) | undefined;

  if (!row || isExpired(row.expiresAt)) {
    if (row) {
      getDb()
        .prepare("DELETE FROM sessions WHERE tokenHash = ?")
        .run(hashToken(token));
    }
    return null;
  }

  if (!isUserLoginEnabled(row.id)) {
    getDb()
      .prepare("DELETE FROM sessions WHERE tokenHash = ?")
      .run(hashToken(token));
    return null;
  }

  return mapUser(row);
}

export function isUserLoginEnabled(userId: string) {
  const person = getDb()
    .prepare("SELECT loginEnabled FROM people WHERE userId = ?")
    .get(userId) as { loginEnabled: number } | undefined;
  if (!person) return true;
  return Boolean(person.loginEnabled);
}

export function getPersonForUser(userId: string): PersonWithTitle | null {
  const row = getDb()
    .prepare(
      `SELECT people.*, job_titles.name AS titleName, job_titles.canUpdateSubtree
       FROM people
       JOIN job_titles ON job_titles.id = people.jobTitleId
       WHERE people.userId = ?`,
    )
    .get(userId) as
    | (Omit<PersonWithTitle, "canUpdateSubtree" | "loginEnabled"> & {
        canUpdateSubtree: number;
        loginEnabled: number;
      })
    | undefined;

  if (!row) return null;
  return {
    ...row,
    email: row.email ?? "",
    canUpdateSubtree: Boolean(row.canUpdateSubtree),
    loginEnabled: Boolean(row.loginEnabled),
  };
}

export function homePathForUser(user: User) {
  if (user.isAdmin) return "/admin";
  const person = getPersonForUser(user.id);
  return person?.canUpdateSubtree ? "/my-team" : "/chart";
}

export function authenticateUser(username: string, password: string) {
  const normalized = normalizeUsername(username);
  const row = getDb()
    .prepare(`${USER_SELECT} WHERE username = ? OR email = ?`)
    .get(normalized, normalizeEmail(username)) as UserRow | undefined;

  if (!row?.passwordHash || !verifyPassword(password, row.passwordHash)) {
    return null;
  }
  if (!isUserLoginEnabled(row.id)) {
    return null;
  }
  return mapUser(row);
}

export function createAdmin(
  email: string,
  name: string,
  username: string,
  password: string,
) {
  const parsedUsername = parseUsername(username);
  parsePassword(password);
  if (usernameTaken(parsedUsername)) {
    throw new Error("That username is already taken.");
  }
  const id = newId();
  getDb()
    .prepare(
      "INSERT INTO users (id, email, name, username, passwordHash, isAdmin) VALUES (?, ?, ?, ?, ?, 1)",
    )
    .run(
      id,
      normalizeEmail(email),
      name.trim(),
      parsedUsername,
      hashPassword(password),
    );
  return getUserById(id)!;
}

export function setUserCredentials(
  userId: string,
  username: string,
  password: string,
) {
  const user = getUserRowById(userId);
  if (!user) throw new Error("Account was not found.");
  const parsedUsername = parseUsername(username);
  parsePassword(password);
  if (usernameTaken(parsedUsername, userId)) {
    throw new Error("That username is already taken.");
  }
  getDb()
    .prepare("UPDATE users SET username = ?, passwordHash = ? WHERE id = ?")
    .run(parsedUsername, hashPassword(password), userId);
  clearUserSessions(userId);
  return getUserById(userId)!;
}

export function setUserPassword(userId: string, password: string) {
  const user = getUserRowById(userId);
  if (!user) throw new Error("Account was not found.");
  parsePassword(password);
  getDb()
    .prepare("UPDATE users SET passwordHash = ? WHERE id = ?")
    .run(hashPassword(password), userId);
  clearUserSessions(userId);
  return getUserById(userId)!;
}

export function setInviteeCredentials(userId: string, password: string) {
  const user = getUserRowById(userId);
  if (!user) throw new Error("Account was not found.");
  if (user.isAdmin) {
    throw new Error("Admin credentials are set separately.");
  }
  const username = normalizeEmail(user.email);
  parsePassword(password);
  if (usernameTaken(username, userId)) {
    throw new Error("That email is already used as a username.");
  }
  getDb()
    .prepare("UPDATE users SET username = ?, passwordHash = ? WHERE id = ?")
    .run(username, hashPassword(password), userId);
  clearUserSessions(userId);
  return getUserById(userId)!;
}

export function createUserWithCredentials(
  email: string,
  name: string,
  password: string,
) {
  const normalizedEmail = normalizeEmail(email);
  const existing = getDb()
    .prepare(`${USER_SELECT} WHERE email = ?`)
    .get(normalizedEmail) as UserRow | undefined;

  if (existing) {
    if (existing.username && existing.passwordHash) {
      throw new Error("An account already exists for this invite. Sign in with your email and password.");
    }
    return setInviteeCredentials(existing.id, password);
  }

  parsePassword(password);
  if (usernameTaken(normalizedEmail)) {
    throw new Error("That email is already used as a username.");
  }
  const id = newId();
  getDb()
    .prepare(
      "INSERT INTO users (id, email, name, username, passwordHash, isAdmin) VALUES (?, ?, ?, ?, ?, 0)",
    )
    .run(
      id,
      normalizedEmail,
      name.trim(),
      normalizedEmail,
      hashPassword(password),
    );
  return getUserById(id)!;
}

export function createPasswordReset(userId: string) {
  const user = getUserById(userId);
  if (!user) throw new Error("This person has not joined yet.");
  const token = newToken();
  const db = getDb();
  db.prepare(
    "UPDATE password_resets SET expiresAt = ? WHERE userId = ? AND usedAt IS NULL",
  ).run(new Date().toISOString(), userId);
  db.prepare(
    "INSERT INTO password_resets (id, token, userId, expiresAt) VALUES (?, ?, ?, ?)",
  ).run(newId(), token, userId, addDays(7));
  return token;
}

export function getPasswordResetByToken(token: string) {
  return (
    (getDb()
      .prepare("SELECT * FROM password_resets WHERE token = ?")
      .get(token) as
      | {
          id: string;
          token: string;
          userId: string;
          expiresAt: string;
          usedAt: string | null;
        }
      | undefined) ?? null
  );
}

export function getLatestPasswordResetForUser(userId: string) {
  return (
    (getDb()
      .prepare(
        "SELECT * FROM password_resets WHERE userId = ? ORDER BY expiresAt DESC LIMIT 1",
      )
      .get(userId) as
      | {
          id: string;
          token: string;
          userId: string;
          expiresAt: string;
          usedAt: string | null;
        }
      | undefined) ?? null
  );
}

export function consumePasswordReset(token: string) {
  const reset = getPasswordResetByToken(token);
  if (!reset) throw new Error("This reset link is invalid.");
  if (reset.usedAt) throw new Error("This reset link has already been used.");
  if (isExpired(reset.expiresAt)) throw new Error("This reset link has expired.");
  const user = getUserById(reset.userId);
  if (!user) throw new Error("This account is no longer available.");
  if (!isUserLoginEnabled(user.id)) {
    throw new Error("Sign-in is disabled for this account. Ask your manager to enable login.");
  }
  return { reset, user };
}

export function markPasswordResetUsed(resetId: string) {
  getDb()
    .prepare("UPDATE password_resets SET usedAt = ? WHERE id = ?")
    .run(new Date().toISOString(), resetId);
}
