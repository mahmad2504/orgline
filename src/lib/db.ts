import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "orgchart.db");

let db: Database.Database | null = null;
let migrated = false;

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const uploadsDir = path.join(dataDir, "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

function migrate(database: Database.Database) {
  database.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      username TEXT UNIQUE COLLATE NOCASE,
      passwordHash TEXT,
      isAdmin INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS job_titles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      sortOrder INTEGER NOT NULL,
      canUpdateSubtree INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS people (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      jobTitleId TEXT NOT NULL REFERENCES job_titles(id),
      photoPath TEXT,
      managerId TEXT REFERENCES people(id),
      userId TEXT REFERENCES users(id),
      loginEnabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS invites (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL COLLATE NOCASE,
      personId TEXT NOT NULL REFERENCES people(id),
      invitedByUserId TEXT NOT NULL REFERENCES users(id),
      expiresAt TEXT NOT NULL,
      acceptedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS magic_links (
      id TEXT PRIMARY KEY,
      tokenHash TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL COLLATE NOCASE,
      expiresAt TEXT NOT NULL,
      usedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      tokenHash TEXT NOT NULL UNIQUE,
      userId TEXT NOT NULL REFERENCES users(id),
      expiresAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      userId TEXT NOT NULL REFERENCES users(id),
      expiresAt TEXT NOT NULL,
      usedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS allowed_emails (
      email TEXT PRIMARY KEY COLLATE NOCASE,
      createdAt TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_people_managerId ON people(managerId);
    CREATE INDEX IF NOT EXISTS idx_people_name ON people(name);
    CREATE INDEX IF NOT EXISTS idx_invites_person_expires ON invites(personId, expiresAt);
    CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(userId, expiresAt);
  `);

  const userColumns = database
    .prepare("PRAGMA table_info(users)")
    .all() as { name: string }[];
  const userColumnNames = new Set(userColumns.map((column) => column.name));
  if (!userColumnNames.has("username")) {
    database.exec("ALTER TABLE users ADD COLUMN username TEXT COLLATE NOCASE");
  }
  if (!userColumnNames.has("passwordHash")) {
    database.exec("ALTER TABLE users ADD COLUMN passwordHash TEXT");
  }
  database.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username)",
  );
  database.exec(`
    UPDATE users
    SET username = lower(email)
    WHERE isAdmin = 0
      AND passwordHash IS NOT NULL
      AND email IS NOT NULL
      AND TRIM(email) != ''
      AND (username IS NULL OR username != lower(email));
  `);

  const peopleColumns = database
    .prepare("PRAGMA table_info(people)")
    .all() as { name: string }[];
  const peopleColumnNames = new Set(peopleColumns.map((column) => column.name));
  if (!peopleColumnNames.has("loginEnabled")) {
    database.exec(
      "ALTER TABLE people ADD COLUMN loginEnabled INTEGER NOT NULL DEFAULT 1",
    );
  }

  database.exec(`
    INSERT OR IGNORE INTO allowed_emails (email, createdAt)
    SELECT email, datetime('now')
    FROM people
    WHERE email IS NOT NULL AND TRIM(email) != '';
  `);
}

export function getDb() {
  if (!db) {
    ensureDataDir();
    db = new Database(dbPath);
  }
  if (!migrated) {
    migrate(db);
    migrated = true;
  }
  return db;
}

export function uploadsDir() {
  ensureDataDir();
  return path.join(dataDir, "uploads");
}
