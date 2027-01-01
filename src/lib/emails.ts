import { getDb } from "./db";
import { isValidEmail, normalizeEmail } from "./crypto";
import { clampPage, likeContains, PAGE_SIZE, pageCount } from "./paging";
import type { PageResult } from "./types";

export type AllowedEmailRow = {
  email: string;
  onChart: boolean;
  personName: string | null;
  reportCount: number;
  isRoot: boolean;
};

const EMAIL_TOKEN = /[^\s,;<>"]+@[^\s,;<>"]+\.[^\s,;<>"]+/g;

export function parseEmailsFromText(text: string) {
  const matches = text.replace(/^\uFEFF/, "").match(EMAIL_TOKEN) ?? [];
  const emails = new Set<string>();
  for (const match of matches) {
    const normalized = normalizeEmail(match.replace(/^["']|["']$/g, ""));
    if (isValidEmail(normalized)) emails.add(normalized);
  }
  return [...emails];
}

export function listAllowedEmails(options?: {
  q?: string;
  status?: string;
  page?: number;
}): PageResult<AllowedEmailRow> {
  const q = options?.q?.trim() ?? "";
  const status = options?.status ?? "all";
  const pageSize = PAGE_SIZE;
  const filters: string[] = [];
  const params: string[] = [];

  if (q) {
    filters.push("(allowed_emails.email LIKE ? OR people.name LIKE ?)");
    const like = likeContains(q);
    params.push(like, like);
  }
  if (status === "available") {
    filters.push("people.id IS NULL");
  } else if (status === "on-chart") {
    filters.push("people.id IS NOT NULL");
  }

  const where = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
  const from = `
    FROM allowed_emails
    LEFT JOIN people ON people.email = allowed_emails.email
    ${where}
  `;
  const total = (
    getDb()
      .prepare(`SELECT COUNT(*) AS count ${from}`)
      .get(...params) as { count: number }
  ).count;
  const page = clampPage(options?.page ?? 1, total, pageSize);
  const rows = getDb()
    .prepare(
      `SELECT allowed_emails.email,
              people.name AS personName,
              people.managerId AS managerId,
              (
                SELECT COUNT(*)
                FROM people AS reports
                WHERE reports.managerId = people.id
              ) AS reportCount
       ${from}
       ORDER BY allowed_emails.email
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, (page - 1) * pageSize) as {
    email: string;
    personName: string | null;
    managerId: string | null;
    reportCount: number;
  }[];

  return {
    rows: rows.map((row) => ({
      email: row.email,
      onChart: Boolean(row.personName),
      personName: row.personName,
      reportCount: row.personName ? row.reportCount : 0,
      isRoot: Boolean(row.personName) && row.managerId == null,
    })),
    total,
    page,
    pageSize,
    pageCount: pageCount(total, pageSize),
  };
}

export function countAllowedEmails() {
  const row = getDb()
    .prepare("SELECT COUNT(*) AS count FROM allowed_emails")
    .get() as { count: number };
  return row.count;
}

export function listAllAllowedEmails() {
  const rows = getDb()
    .prepare("SELECT email FROM allowed_emails ORDER BY email")
    .all() as { email: string }[];
  return rows.map((row) => row.email);
}

export function formatAllowedEmailsText(emails: string[]) {
  return emails.length === 0 ? "" : `${emails.join("\r\n")}\r\n`;
}

export function isAllowedEmail(email: string) {
  const row = getDb()
    .prepare("SELECT email FROM allowed_emails WHERE email = ?")
    .get(normalizeEmail(email)) as { email: string } | undefined;
  return Boolean(row);
}

export function searchAvailableEmails(query: string) {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const rows = getDb()
    .prepare(
      `SELECT allowed_emails.email
       FROM allowed_emails
       LEFT JOIN people ON people.email = allowed_emails.email
       WHERE people.id IS NULL
         AND allowed_emails.email LIKE ?
       ORDER BY allowed_emails.email
       LIMIT 10`,
    )
    .all(likeContains(trimmed)) as { email: string }[];

  return rows.map((row) => row.email);
}

export function removeAllowedEmail(email: string) {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) {
    throw new Error("Enter a valid email address.");
  }
  if (!isAllowedEmail(normalized)) {
    throw new Error("That email is not on the approved list.");
  }

  getDb().prepare("DELETE FROM allowed_emails WHERE email = ?").run(normalized);
  return { email: normalized, total: countAllowedEmails() };
}

export function addAllowedEmail(email: string) {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    throw new Error("Enter an email address.");
  }
  if (!isValidEmail(normalized)) {
    throw new Error("Enter a valid email address.");
  }
  if (isAllowedEmail(normalized)) {
    throw new Error("That email is already on the approved list.");
  }

  getDb()
    .prepare("INSERT INTO allowed_emails (email, createdAt) VALUES (?, ?)")
    .run(normalized, new Date().toISOString());

  return { email: normalized, total: countAllowedEmails() };
}

export function addAllowedEmails(emails: string[]) {
  if (emails.length === 0) {
    throw new Error("No valid email addresses were found in that file.");
  }

  const db = getDb();
  const insert = db.prepare(
    "INSERT OR IGNORE INTO allowed_emails (email, createdAt) VALUES (?, ?)",
  );
  const createdAt = new Date().toISOString();
  let added = 0;

  const tx = db.transaction(() => {
    for (const email of emails) {
      const result = insert.run(normalizeEmail(email), createdAt);
      added += result.changes;
    }
  });
  tx();

  return {
    added,
    skipped: emails.length - added,
    total: countAllowedEmails(),
  };
}

export async function readEmailListFile(file: File) {
  if (!file || file.size === 0) {
    throw new Error("Choose a CSV or TXT file of email addresses.");
  }
  if (file.size > 1024 * 1024) {
    throw new Error("Email list must be 1 MB or smaller.");
  }

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  const allowedType =
    name.endsWith(".csv") ||
    name.endsWith(".txt") ||
    type === "text/csv" ||
    type === "text/plain" ||
    type === "application/vnd.ms-excel";
  if (!allowedType) {
    throw new Error("Upload a CSV or TXT file of email addresses.");
  }

  return parseEmailsFromText(await file.text());
}
