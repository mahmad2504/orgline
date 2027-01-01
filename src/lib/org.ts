import { getDb } from "./db";
import {
  addDays,
  isExpired,
  isValidEmail,
  newId,
  newToken,
  normalizeEmail,
} from "./crypto";
import {
  countAllowedEmails,
  isAllowedEmail,
  removeAllowedEmail,
} from "./emails";
import { clampPage, likeContains, PAGE_SIZE, pageCount } from "./paging";
import { clearUserSessions } from "./auth";
import { deletePhotoFile, photoPublicUrl } from "./photos";
import type {
  AdminPersonRow,
  ChartFocusPayload,
  ChartNode,
  ChartSearchHit,
  Invite,
  JobTitle,
  PageResult,
  Person,
  PersonWithTitle,
  TeamReport,
} from "./types";

type TitleRow = {
  id: string;
  name: string;
  sortOrder: number;
  canUpdateSubtree: number;
};

type PersonRow = Omit<Person, "email" | "loginEnabled"> & {
  email: string | null;
  loginEnabled?: number;
  titleName?: string;
  canUpdateSubtree?: number;
  reportCount?: number;
};

function mapTitle(row: TitleRow): JobTitle {
  return {
    id: row.id,
    name: row.name,
    sortOrder: row.sortOrder,
    canUpdateSubtree: Boolean(row.canUpdateSubtree),
  };
}

function mapPerson(row: PersonRow): PersonWithTitle {
  return {
    id: row.id,
    email: row.email ?? "",
    name: row.name,
    jobTitleId: row.jobTitleId,
    photoPath: row.photoPath,
    managerId: row.managerId,
    userId: row.userId,
    loginEnabled: row.loginEnabled === undefined ? true : Boolean(row.loginEnabled),
    titleName: row.titleName ?? "",
    canUpdateSubtree: Boolean(row.canUpdateSubtree),
  };
}

export function listJobTitles() {
  const rows = getDb()
    .prepare(
      "SELECT id, name, sortOrder, canUpdateSubtree FROM job_titles ORDER BY sortOrder, name",
    )
    .all() as TitleRow[];
  return rows.map(mapTitle);
}

export function countJobTitles() {
  return (
    getDb().prepare("SELECT COUNT(*) AS count FROM job_titles").get() as {
      count: number;
    }
  ).count;
}

export function listJobTitlesPage(options?: {
  q?: string;
  status?: string;
  page?: number;
}): PageResult<JobTitle> {
  const q = options?.q?.trim() ?? "";
  const status = options?.status ?? "all";
  const pageSize = PAGE_SIZE;
  const filters: string[] = [];
  const params: string[] = [];

  if (q) {
    filters.push("name LIKE ?");
    params.push(likeContains(q));
  }
  if (status === "updater") {
    filters.push("canUpdateSubtree = 1");
  } else if (status === "view-only") {
    filters.push("canUpdateSubtree = 0");
  }

  const where = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
  const total = (
    getDb()
      .prepare(`SELECT COUNT(*) AS count FROM job_titles ${where}`)
      .get(...params) as { count: number }
  ).count;
  const page = clampPage(options?.page ?? 1, total, pageSize);
  const rows = getDb()
    .prepare(
      `SELECT id, name, sortOrder, canUpdateSubtree
       FROM job_titles
       ${where}
       ORDER BY sortOrder, name
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, (page - 1) * pageSize) as TitleRow[];

  return {
    rows: rows.map(mapTitle),
    total,
    page,
    pageSize,
    pageCount: pageCount(total, pageSize),
  };
}

export function getJobTitle(id: string) {
  const row = getDb()
    .prepare(
      "SELECT id, name, sortOrder, canUpdateSubtree FROM job_titles WHERE id = ?",
    )
    .get(id) as TitleRow | undefined;
  return row ? mapTitle(row) : null;
}

export function createJobTitle(name: string, canUpdateSubtree: boolean) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Job title is required.");
  const max = getDb()
    .prepare("SELECT COALESCE(MAX(sortOrder), 0) AS max FROM job_titles")
    .get() as { max: number };
  try {
    getDb()
      .prepare(
        "INSERT INTO job_titles (id, name, sortOrder, canUpdateSubtree) VALUES (?, ?, ?, ?)",
      )
      .run(newId(), trimmed, max.max + 1, canUpdateSubtree ? 1 : 0);
  } catch {
    throw new Error("That job title already exists.");
  }
  return { name: trimmed, total: countJobTitles() };
}

export function updateJobTitle(
  id: string,
  name: string,
  canUpdateSubtree: boolean,
) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Job title is required.");
  try {
    getDb()
      .prepare(
        "UPDATE job_titles SET name = ?, canUpdateSubtree = ? WHERE id = ?",
      )
      .run(trimmed, canUpdateSubtree ? 1 : 0, id);
  } catch {
    throw new Error("That job title already exists.");
  }
}

export function deleteJobTitle(id: string) {
  const used = getDb()
    .prepare("SELECT id FROM people WHERE jobTitleId = ? LIMIT 1")
    .get(id);
  if (used) {
    throw new Error("This title is assigned to someone on the chart.");
  }
  getDb().prepare("DELETE FROM job_titles WHERE id = ?").run(id);
}

export function getPersonPhotoPath(id: string) {
  const row = getDb()
    .prepare("SELECT photoPath FROM people WHERE id = ?")
    .get(id) as { photoPath: string | null } | undefined;
  return row?.photoPath ?? null;
}

export function getPerson(id: string) {
  const row = getDb()
    .prepare(
      `SELECT people.*, job_titles.name AS titleName, job_titles.canUpdateSubtree
       FROM people
       JOIN job_titles ON job_titles.id = people.jobTitleId
       WHERE people.id = ?`,
    )
    .get(id) as PersonRow | undefined;
  return row ? mapPerson(row) : null;
}

export function getRootPerson() {
  const row = getDb()
    .prepare(
      `SELECT people.*, job_titles.name AS titleName, job_titles.canUpdateSubtree
       FROM people
       JOIN job_titles ON job_titles.id = people.jobTitleId
       WHERE people.managerId IS NULL
       LIMIT 1`,
    )
    .get() as PersonRow | undefined;
  return row ? mapPerson(row) : null;
}

export function listDirectReports(managerId: string) {
  const rows = getDb()
    .prepare(
      `SELECT people.*, job_titles.name AS titleName, job_titles.canUpdateSubtree
       FROM people
       JOIN job_titles ON job_titles.id = people.jobTitleId
       WHERE people.managerId = ?
       ORDER BY people.name`,
    )
    .all(managerId) as PersonRow[];
  return rows.map(mapPerson);
}

export function listDirectReportsForTeam(managerId: string): TeamReport[] {
  const rows = getDb()
    .prepare(
      `SELECT people.*, job_titles.name AS titleName, job_titles.canUpdateSubtree,
              latest.token, latest.expiresAt, latest.acceptedAt,
              (SELECT COUNT(*) FROM people AS reports WHERE reports.managerId = people.id) AS reportCount
       FROM people
       JOIN job_titles ON job_titles.id = people.jobTitleId
       LEFT JOIN (
         SELECT personId, token, expiresAt, acceptedAt,
                ROW_NUMBER() OVER (PARTITION BY personId ORDER BY expiresAt DESC) AS rn
         FROM invites
       ) latest ON latest.personId = people.id AND latest.rn = 1
       WHERE people.managerId = ?
       ORDER BY people.name`,
    )
    .all(managerId) as Array<
    PersonRow & {
      token: string | null;
      expiresAt: string | null;
      acceptedAt: string | null;
    }
  >;

  return rows.map((row) => {
    const person = mapPerson(row);
    const inviteAccepted = Boolean(row.acceptedAt || person.userId);
    const inviteExpired = Boolean(
      row.expiresAt && !row.acceptedAt && isExpired(row.expiresAt),
    );
    return {
      ...person,
      inviteAccepted,
      inviteExpired,
      inviteToken:
        person.loginEnabled && row.token && !row.acceptedAt && !inviteExpired
          ? row.token
          : null,
      reportCount: Number(row.reportCount ?? 0),
    };
  });
}

export function emailTaken(email: string, exceptPersonId?: string) {
  const row = getDb()
    .prepare("SELECT id FROM people WHERE email = ?")
    .get(normalizeEmail(email)) as { id: string } | undefined;
  return Boolean(row && row.id !== exceptPersonId);
}

function requireTitle(jobTitleId: string) {
  const title = getJobTitle(jobTitleId);
  if (!title) throw new Error("Choose a job title from the configured list.");
  return title;
}

function parseEmail(email: string | null | undefined) {
  const value = email?.trim() ?? "";
  if (!value) throw new Error("Email is required.");
  const normalized = normalizeEmail(value);
  if (!isValidEmail(normalized)) throw new Error("Enter a valid email address.");
  return normalized;
}

function requireApprovedEmail(email: string, exceptPersonId?: string) {
  if (countAllowedEmails() === 0) {
    throw new Error("Admin has not uploaded an approved email list yet.");
  }
  if (!isAllowedEmail(email)) {
    throw new Error("That email is not on the admin-approved list.");
  }
  if (emailTaken(email, exceptPersonId)) {
    throw new Error("That email is already used in another part of the org chart.");
  }
}

export function createInvite(personId: string, email: string, invitedByUserId: string) {
  const token = newToken();
  const db = getDb();
  db.prepare(
    "UPDATE invites SET expiresAt = ? WHERE personId = ? AND acceptedAt IS NULL",
  ).run(new Date().toISOString(), personId);
  db.prepare(
    `INSERT INTO invites (id, token, email, personId, invitedByUserId, expiresAt)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(newId(), token, normalizeEmail(email), personId, invitedByUserId, addDays(14));
  return token;
}

export function getInviteByToken(token: string) {
  return (
    (getDb()
      .prepare("SELECT * FROM invites WHERE token = ?")
      .get(token) as Invite | undefined) ?? null
  );
}

export function getLatestInviteForPerson(personId: string) {
  return (
    (getDb()
      .prepare(
        "SELECT * FROM invites WHERE personId = ? ORDER BY expiresAt DESC LIMIT 1",
      )
      .get(personId) as Invite | undefined) ?? null
  );
}

export function createRootPerson(input: {
  name: string;
  email: string;
  jobTitleId: string;
  invitedByUserId: string;
}) {
  if (getRootPerson()) throw new Error("A root person already exists.");
  const name = input.name.trim();
  if (!name) throw new Error("Name is required.");
  const email = parseEmail(input.email);
  const title = requireTitle(input.jobTitleId);
  if (!title.canUpdateSubtree) {
    throw new Error("The root person needs a title that can update the subtree.");
  }
  requireApprovedEmail(email);

  const id = newId();
  getDb()
    .prepare(
      `INSERT INTO people (id, email, name, jobTitleId, managerId, loginEnabled)
       VALUES (?, ?, ?, ?, NULL, 1)`,
    )
    .run(id, email, name, title.id);
  const token = createInvite(id, email, input.invitedByUserId);
  return { personId: id, token };
}

export function addDirectReport(input: {
  managerId: string;
  name: string;
  email: string;
  jobTitleId: string;
  invitedByUserId: string;
  loginEnabled?: boolean;
}) {
  const manager = getPerson(input.managerId);
  if (!manager) throw new Error("Manager was not found.");
  const name = input.name.trim();
  if (!name) throw new Error("Name is required.");
  const title = requireTitle(input.jobTitleId);
  const email = parseEmail(input.email);
  requireApprovedEmail(email);
  const loginEnabled = input.loginEnabled !== false;

  const id = newId();
  getDb()
    .prepare(
      `INSERT INTO people (id, email, name, jobTitleId, managerId, loginEnabled)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(id, email, name, title.id, manager.id, loginEnabled ? 1 : 0);

  const token = loginEnabled
    ? createInvite(id, email, input.invitedByUserId)
    : null;
  return { personId: id, token };
}

function expireUnusedInvites(personId: string) {
  getDb()
    .prepare(
      "UPDATE invites SET expiresAt = ? WHERE personId = ? AND acceptedAt IS NULL",
    )
    .run(new Date().toISOString(), personId);
}

function requireLoginEnabled(person: PersonWithTitle, action: string) {
  if (!person.loginEnabled) {
    throw new Error(`Sign-in is disabled for this person. ${action}`);
  }
}

export function updatePersonDetails(input: {
  personId: string;
  name: string;
  jobTitleId: string;
  email?: string | null;
  invitedByUserId: string;
  loginEnabled?: boolean;
}) {
  const person = getPerson(input.personId);
  if (!person) throw new Error("Person was not found.");
  const name = input.name.trim();
  if (!name) throw new Error("Name is required.");
  const title = requireTitle(input.jobTitleId);
  if (!person.managerId && !title.canUpdateSubtree) {
    throw new Error("The root person needs a title that can update the subtree.");
  }

  const nextEmail = parseEmail(input.email ?? person.email);
  if (person.userId && person.email && nextEmail !== person.email) {
    throw new Error("Email cannot be changed after this person has signed in.");
  }
  requireApprovedEmail(nextEmail, person.id);

  let nextLoginEnabled = person.loginEnabled;
  if (input.loginEnabled !== undefined) {
    if (!person.managerId && !input.loginEnabled) {
      throw new Error("The root person must be able to sign in.");
    }
    nextLoginEnabled = input.loginEnabled;
  }
  if (!person.managerId) nextLoginEnabled = true;

  getDb()
    .prepare(
      "UPDATE people SET name = ?, jobTitleId = ?, email = ?, loginEnabled = ? WHERE id = ?",
    )
    .run(name, title.id, nextEmail, nextLoginEnabled ? 1 : 0, person.id);

  if (person.userId) {
    getDb()
      .prepare("UPDATE users SET name = ? WHERE id = ?")
      .run(name, person.userId);
  }

  if (!nextLoginEnabled) {
    expireUnusedInvites(person.id);
    if (person.userId) clearUserSessions(person.userId);
    return null;
  }

  let token: string | null = null;
  if (!person.userId) {
    const existing = getLatestInviteForPerson(person.id);
    const loginTurnedOn = !person.loginEnabled && nextLoginEnabled;
    if (
      loginTurnedOn ||
      !existing ||
      existing.acceptedAt ||
      isExpired(existing.expiresAt) ||
      existing.email !== nextEmail
    ) {
      token = createInvite(person.id, nextEmail, input.invitedByUserId);
    }
  }
  return token;
}

export function setPersonJobTitle(input: { personId: string; jobTitleId: string }) {
  const person = getPerson(input.personId);
  if (!person) throw new Error("Person was not found.");
  const title = requireTitle(input.jobTitleId);
  if (!person.managerId && !title.canUpdateSubtree) {
    throw new Error("The root person needs a title that can update the subtree.");
  }
  if (person.jobTitleId === title.id) return;

  getDb()
    .prepare("UPDATE people SET jobTitleId = ? WHERE id = ?")
    .run(title.id, person.id);
}

export function setDirectReportLoginEnabled(input: {
  personId: string;
  loginEnabled: boolean;
  invitedByUserId: string;
}) {
  const person = getPerson(input.personId);
  if (!person) throw new Error("Person was not found.");
  if (!person.managerId) {
    throw new Error("The root person must be able to sign in.");
  }

  if (person.loginEnabled === input.loginEnabled) {
    return null;
  }

  getDb()
    .prepare("UPDATE people SET loginEnabled = ? WHERE id = ?")
    .run(input.loginEnabled ? 1 : 0, person.id);

  if (!input.loginEnabled) {
    expireUnusedInvites(person.id);
    if (person.userId) clearUserSessions(person.userId);
    return null;
  }

  if (person.userId) return null;

  const existing = getLatestInviteForPerson(person.id);
  if (
    !existing ||
    existing.acceptedAt ||
    isExpired(existing.expiresAt) ||
    existing.email !== person.email
  ) {
    return createInvite(person.id, person.email, input.invitedByUserId);
  }
  return existing.token;
}

export function setPersonPhoto(personId: string, photoPath: string | null) {
  const person = getPerson(personId);
  if (!person) throw new Error("Person was not found.");
  if (person.photoPath && person.photoPath !== photoPath) {
    deletePhotoFile(person.photoPath);
  }
  getDb()
    .prepare("UPDATE people SET photoPath = ? WHERE id = ?")
    .run(photoPath, personId);
}

function collectSubtreeIds(personId: string) {
  const ids = [personId];
  const children = getDb()
    .prepare("SELECT id FROM people WHERE managerId = ?")
    .all(personId) as { id: string }[];
  for (const child of children) {
    ids.push(...collectSubtreeIds(child.id));
  }
  return ids;
}

export function isInSubtree(rootPersonId: string, targetPersonId: string) {
  if (!rootPersonId || !targetPersonId) return false;
  if (rootPersonId === targetPersonId) {
    return Boolean(getPerson(rootPersonId));
  }

  const row = getDb()
    .prepare(
      `WITH RECURSIVE chain AS (
         SELECT id, managerId FROM people WHERE id = ?
         UNION ALL
         SELECT people.id, people.managerId
         FROM people
         JOIN chain ON people.id = chain.managerId
       )
       SELECT id FROM chain WHERE id = ? LIMIT 1`,
    )
    .get(targetPersonId, rootPersonId) as { id: string } | undefined;
  return Boolean(row);
}

export function deleteSubtree(
  personId: string,
  options?: { allowRoot?: boolean },
) {
  const person = getPerson(personId);
  if (!person) throw new Error("Person was not found.");
  if (!person.managerId && !options?.allowRoot) {
    throw new Error("The root person cannot be removed from My team.");
  }

  const ids = collectSubtreeIds(personId).reverse();
  const db = getDb();
  const tx = db.transaction(() => {
    for (const id of ids) {
      const current = getPerson(id);
      if (current?.photoPath) deletePhotoFile(current.photoPath);
      db.prepare("DELETE FROM invites WHERE personId = ?").run(id);
      db.prepare("DELETE FROM people WHERE id = ?").run(id);
    }
  });
  tx();
}

export function acceptInvite(token: string) {
  const invite = getInviteByToken(token);
  if (!invite) throw new Error("This invite link is invalid.");
  if (invite.acceptedAt) {
    throw new Error("This invite has already been used. Sign in with your email and password.");
  }
  if (isExpired(invite.expiresAt)) throw new Error("This invite link has expired.");
  const person = getPerson(invite.personId);
  if (!person) throw new Error("The invited person is no longer on the chart.");
  if (!person.loginEnabled) {
    throw new Error("Sign-in is disabled for this person. Ask your manager to enable login.");
  }
  if (person.userId) {
    throw new Error("This invite has already been used. Sign in with your email and password.");
  }
  return { invite, person };
}

export function markInviteAccepted(inviteId: string, personId: string, userId: string) {
  const db = getDb();
  db.prepare("UPDATE invites SET acceptedAt = ? WHERE id = ?").run(
    new Date().toISOString(),
    inviteId,
  );
  db.prepare("UPDATE people SET userId = ? WHERE id = ?").run(userId, personId);
}

const CHART_PERSON_SELECT = `
  SELECT people.*, job_titles.name AS titleName, job_titles.canUpdateSubtree,
         (SELECT COUNT(*) FROM people AS reports WHERE reports.managerId = people.id) AS reportCount
  FROM people
  JOIN job_titles ON job_titles.id = people.jobTitleId
`;

function mapChartNode(
  row: PersonRow,
  children: ChartNode[] = [],
  childrenLoaded = false,
): ChartNode {
  const person = mapPerson(row);
  return {
    id: person.id,
    name: person.name,
    email: person.email,
    titleName: person.titleName,
    photoUrl: photoPublicUrl(person.id, person.photoPath),
    reportCount: Number(row.reportCount ?? 0),
    canUpdateSubtree: person.canUpdateSubtree,
    children,
    childrenLoaded,
  };
}

export function listChartChildren(managerId: string): ChartNode[] {
  const rows = getDb()
    .prepare(
      `${CHART_PERSON_SELECT}
       WHERE people.managerId = ?
       ORDER BY people.name`,
    )
    .all(managerId) as PersonRow[];
  return rows.map((row) => mapChartNode(row));
}

export function getChartOverview(): ChartNode | null {
  const root = getDb()
    .prepare(
      `${CHART_PERSON_SELECT}
       WHERE people.managerId IS NULL
       LIMIT 1`,
    )
    .get() as PersonRow | undefined;
  if (!root) return null;
  return mapChartNode(root, listChartChildren(root.id), true);
}

export function getChartOverviewForPerson(personId: string): ChartNode | null {
  const row = getDb()
    .prepare(
      `${CHART_PERSON_SELECT}
       WHERE people.id = ?
       LIMIT 1`,
    )
    .get(personId) as PersonRow | undefined;
  if (!row) return null;
  return mapChartNode(row, listChartChildren(row.id), true);
}

export function searchChartPeople(
  query: string,
  rootPersonId?: string | null,
): ChartSearchHit[] {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const like = likeContains(trimmed);

  if (rootPersonId) {
    return getDb()
      .prepare(
        `WITH RECURSIVE subtree AS (
           SELECT id FROM people WHERE id = ?
           UNION ALL
           SELECT people.id
           FROM people
           JOIN subtree ON people.managerId = subtree.id
         )
         SELECT people.id, people.name, people.email, job_titles.name AS titleName
         FROM people
         JOIN job_titles ON job_titles.id = people.jobTitleId
         JOIN subtree ON subtree.id = people.id
         WHERE people.name LIKE ? OR people.email LIKE ? OR job_titles.name LIKE ?
         ORDER BY people.name
         LIMIT 20`,
      )
      .all(rootPersonId, like, like, like) as ChartSearchHit[];
  }

  return getDb()
    .prepare(
      `SELECT people.id, people.name, people.email, job_titles.name AS titleName
       FROM people
       JOIN job_titles ON job_titles.id = people.jobTitleId
       WHERE people.name LIKE ? OR people.email LIKE ? OR job_titles.name LIKE ?
       ORDER BY people.name
       LIMIT 20`,
    )
    .all(like, like, like) as ChartSearchHit[];
}

export function getChartFocus(
  personId: string,
  rootPersonId?: string | null,
): ChartFocusPayload | null {
  const pathRows = getDb()
    .prepare(
      `WITH RECURSIVE chain AS (
         SELECT id, managerId, 0 AS depth FROM people WHERE id = ?
         UNION ALL
         SELECT people.id, people.managerId, chain.depth + 1
         FROM people
         JOIN chain ON people.id = chain.managerId
       )
       SELECT id FROM chain ORDER BY depth DESC`,
    )
    .all(personId) as { id: string }[];

  if (pathRows.length === 0) return null;

  let pathIds = pathRows.map((row) => row.id);
  if (rootPersonId) {
    const rootIndex = pathIds.indexOf(rootPersonId);
    if (rootIndex < 0) return null;
    pathIds = pathIds.slice(rootIndex);
  }

  const branches: Record<string, ChartNode[]> = {};
  for (const ancestorId of pathIds.slice(0, -1)) {
    branches[ancestorId] = listChartChildren(ancestorId);
  }
  return { pathIds, branches };
}

export function getChartTree(): ChartNode | null {
  return getChartOverview();
}

type AdminListStatus = "all" | "pending" | "expired" | "joined";

export function listAdminPeople(options?: {
  q?: string;
  status?: string;
  page?: number;
}): PageResult<AdminPersonRow> {
  const q = options?.q?.trim() ?? "";
  const status = (options?.status ?? "all") as AdminListStatus;
  const pageSize = PAGE_SIZE;
  const now = new Date().toISOString();
  const filters = ["people.email IS NOT NULL AND TRIM(people.email) != ''"];
  const params: Array<string | number> = [];

  if (q) {
    filters.push("(people.name LIKE ? OR people.email LIKE ?)");
    const like = likeContains(q);
    params.push(like, like);
  }

  if (status === "joined") {
    filters.push(
      "people.loginEnabled = 1 AND (people.userId IS NOT NULL OR latest.acceptedAt IS NOT NULL)",
    );
  } else if (status === "expired") {
    filters.push(
      "people.loginEnabled = 1 AND people.userId IS NULL AND latest.acceptedAt IS NULL AND latest.expiresAt IS NOT NULL AND latest.expiresAt <= ?",
    );
    params.push(now);
  } else if (status === "pending") {
    filters.push(
      "people.loginEnabled = 1 AND people.userId IS NULL AND (latest.acceptedAt IS NULL) AND (latest.expiresAt IS NULL OR latest.expiresAt > ?)",
    );
    params.push(now);
  }

  const where = filters.join(" AND ");
  const from = `
    FROM people
    JOIN job_titles ON job_titles.id = people.jobTitleId
    LEFT JOIN users ON users.id = people.userId
    LEFT JOIN (
      SELECT personId, token, expiresAt, acceptedAt,
             ROW_NUMBER() OVER (PARTITION BY personId ORDER BY expiresAt DESC) AS rn
      FROM invites
    ) latest ON latest.personId = people.id AND latest.rn = 1
    LEFT JOIN (
      SELECT userId, token, expiresAt, usedAt,
             ROW_NUMBER() OVER (PARTITION BY userId ORDER BY expiresAt DESC) AS rn
      FROM password_resets
    ) latestReset ON latestReset.userId = people.userId AND latestReset.rn = 1
    LEFT JOIN (
      SELECT managerId, COUNT(*) AS reportCount
      FROM people
      WHERE managerId IS NOT NULL
      GROUP BY managerId
    ) reports ON reports.managerId = people.id
    WHERE ${where}
  `;

  const total = (
    getDb()
      .prepare(`SELECT COUNT(*) AS count ${from}`)
      .get(...params) as { count: number }
  ).count;
  const page = clampPage(options?.page ?? 1, total, pageSize);
  const rows = getDb()
    .prepare(
      `SELECT people.id, people.name, people.email, people.userId, people.loginEnabled,
              users.username, users.passwordHash,
              job_titles.name AS titleName, job_titles.canUpdateSubtree,
              latest.token, latest.expiresAt, latest.acceptedAt,
              latestReset.token AS resetToken, latestReset.expiresAt AS resetExpiresAt,
              latestReset.usedAt AS resetUsedAt,
              COALESCE(reports.reportCount, 0) AS reportCount
       ${from}
       ORDER BY people.name
       LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, (page - 1) * pageSize) as {
    id: string;
    name: string;
    email: string;
    userId: string | null;
    loginEnabled: number;
    username: string | null;
    passwordHash: string | null;
    titleName: string;
    canUpdateSubtree: number;
    token: string | null;
    expiresAt: string | null;
    acceptedAt: string | null;
    resetToken: string | null;
    resetExpiresAt: string | null;
    resetUsedAt: string | null;
    reportCount: number;
  }[];

  return {
    rows: rows.map((row) => {
      const inviteAccepted = Boolean(row.acceptedAt || row.userId);
      const inviteExpired = Boolean(
        row.expiresAt && !row.acceptedAt && isExpired(row.expiresAt),
      );
      const resetExpired = Boolean(
        row.resetExpiresAt && !row.resetUsedAt && isExpired(row.resetExpiresAt),
      );
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        username: row.username,
        titleName: row.titleName,
        canUpdateSubtree: Boolean(row.canUpdateSubtree),
        inviteToken:
          Boolean(row.loginEnabled) && row.token && !row.acceptedAt ? row.token : null,
        inviteAccepted,
        inviteExpired,
        resetToken:
          Boolean(row.loginEnabled) &&
          row.resetToken &&
          !row.resetUsedAt &&
          !resetExpired
            ? row.resetToken
            : null,
        reportCount: Number(row.reportCount ?? 0),
        signedIn: Boolean(row.userId),
        hasCredentials: Boolean(row.username && row.passwordHash),
        loginEnabled: Boolean(row.loginEnabled),
      };
    }),
    total,
    page,
    pageSize,
    pageCount: pageCount(total, pageSize),
  };
}

export function refreshInvite(personId: string, invitedByUserId: string) {
  const person = getPerson(personId);
  if (!person?.email) throw new Error("This person has no email to invite.");
  requireLoginEnabled(person, "Enable login before creating an invite.");
  if (person.userId) throw new Error("This person has already joined. Use a password reset link instead.");
  return createInvite(person.id, person.email, invitedByUserId);
}

export function createPasswordResetForPerson(personId: string) {
  const person = getPerson(personId);
  if (!person?.userId) {
    throw new Error("This person has not joined yet. Generate an invite link instead.");
  }
  requireLoginEnabled(person, "Enable login before creating a password reset.");
  return person.userId;
}

export function canEditPerson(actorPersonId: string, targetPersonId: string) {
  if (actorPersonId === targetPersonId) return true;
  const target = getPerson(targetPersonId);
  return target?.managerId === actorPersonId;
}

export function canManageTeam(actorPersonId: string, managerPersonId: string) {
  const actor = getPerson(actorPersonId);
  const manager = getPerson(managerPersonId);
  if (!actor?.canUpdateSubtree || !manager?.canUpdateSubtree) return false;
  return isInSubtree(actorPersonId, managerPersonId);
}

export function forceRemoveAllowedEmail(email: string) {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) {
    throw new Error("Enter a valid email address.");
  }
  if (!isAllowedEmail(normalized)) {
    throw new Error("That email is not on the approved list.");
  }

  const person = getDb()
    .prepare("SELECT id, name, managerId FROM people WHERE email = ?")
    .get(normalized) as
    | { id: string; name: string; managerId: string | null }
    | undefined;

  if (person) {
    deleteSubtree(person.id, { allowRoot: true });
  }

  const result = removeAllowedEmail(normalized);
  return {
    ...result,
    removedFromChart: Boolean(person),
    personName: person?.name ?? null,
    removedRoot: Boolean(person && person.managerId == null),
  };
}
