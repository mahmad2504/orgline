const { randomBytes, randomUUID, scryptSync } = require("crypto");
const path = require("path");
const Database = require("better-sqlite3");

const TARGET_PEOPLE = 300;
const DIRECTOR_COUNT = 7;
const MANAGER_COUNT = 42;
const ENGINEER_COUNT = 250;
const TEST_PASSWORD = "TestPass123";

const EXISTING = {
  ceo: "ceo@example.com",
  manager: "manager@example.com",
  sara: "engineer@example.com",
  omar: "omar@example.com",
};

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function pad(value, width) {
  return String(value).padStart(width, "0");
}

function ensureTitle(db, name, sortOrder, canUpdateSubtree) {
  const existing = db
    .prepare("SELECT id FROM job_titles WHERE name = ?")
    .get(name);
  if (existing) {
    db.prepare(
      "UPDATE job_titles SET sortOrder = ?, canUpdateSubtree = ? WHERE id = ?",
    ).run(sortOrder, canUpdateSubtree ? 1 : 0, existing.id);
    return existing.id;
  }
  const id = randomUUID();
  db.prepare(
    "INSERT INTO job_titles (id, name, sortOrder, canUpdateSubtree) VALUES (?, ?, ?, ?)",
  ).run(id, name, sortOrder, canUpdateSubtree ? 1 : 0);
  return id;
}

function getPersonByEmail(db, email) {
  return db.prepare("SELECT * FROM people WHERE email = ?").get(email);
}

function getUserByEmail(db, email) {
  return db.prepare("SELECT * FROM users WHERE email = ?").get(email);
}

function upsertLogin(db, { email, name, username, passwordHash, existingUserId }) {
  const byUsername = db
    .prepare("SELECT id, email FROM users WHERE username = ?")
    .get(username);
  if (byUsername && byUsername.email.toLowerCase() !== email.toLowerCase()) {
    throw new Error(`Username ${username} is already used by ${byUsername.email}.`);
  }

  const existing = existingUserId
    ? db.prepare("SELECT * FROM users WHERE id = ?").get(existingUserId)
    : getUserByEmail(db, email);

  if (existing) {
    if (existing.isAdmin) {
      throw new Error(`Refusing to overwrite admin account ${existing.email}.`);
    }
    db.prepare(
      "UPDATE users SET name = ?, username = ?, passwordHash = ? WHERE id = ?",
    ).run(name, username, passwordHash, existing.id);
    return existing.id;
  }

  const id = randomUUID();
  db.prepare(
    "INSERT INTO users (id, email, name, username, passwordHash, isAdmin) VALUES (?, ?, ?, ?, ?, 0)",
  ).run(id, email, name, username, passwordHash);
  return id;
}

function allowEmail(db, email, createdAt) {
  db.prepare(
    "INSERT OR IGNORE INTO allowed_emails (email, createdAt) VALUES (?, ?)",
  ).run(email, createdAt);
}

function markInvitesAccepted(db, personId) {
  db.prepare(
    "UPDATE invites SET acceptedAt = COALESCE(acceptedAt, ?) WHERE personId = ?",
  ).run(new Date().toISOString(), personId);
}

function insertPerson(db, person) {
  db.prepare(
    `INSERT INTO people (id, email, name, jobTitleId, managerId, userId)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    person.id,
    person.email,
    person.name,
    person.jobTitleId,
    person.managerId,
    person.userId,
  );
}

function seed() {
  const dbPath = path.join(process.cwd(), "data", "orgchart.db");
  const db = new Database(dbPath);
  db.pragma("foreign_keys = ON");

  const peopleCount = db.prepare("SELECT COUNT(*) AS c FROM people").get().c;
  if (peopleCount >= TARGET_PEOPLE) {
    throw new Error(
      `Chart already has ${peopleCount} people. Refusing to seed again.`,
    );
  }

  const ceo = getPersonByEmail(db, EXISTING.ceo);
  const bilal = getPersonByEmail(db, EXISTING.manager);
  const sara = getPersonByEmail(db, EXISTING.sara);
  const omar = getPersonByEmail(db, EXISTING.omar);
  if (!ceo || !bilal || !sara || !omar) {
    throw new Error(
      "Expected existing people ceo@example.com, manager@example.com, engineer@example.com, and omar@example.com.",
    );
  }
  if (peopleCount !== 4) {
    throw new Error(
      `Expected the original 4 chart people before seeding, found ${peopleCount}.`,
    );
  }

  const passwordHash = hashPassword(TEST_PASSWORD);
  const createdAt = new Date().toISOString();

  const run = db.transaction(() => {
    const ceoTitleId = ensureTitle(db, "CEO", 1, true);
    const directorTitleId = ensureTitle(db, "Director", 2, true);
    const managerTitleId = ensureTitle(db, "Manager", 3, true);
    const engineerTitleId = ensureTitle(db, "Software Engineer", 4, false);

    const directors = [];
    const managers = [];
    const engineers = [];

    const ceoUserId = upsertLogin(db, {
      email: ceo.email,
      name: ceo.name,
      username: ceo.email,
      passwordHash,
      existingUserId: ceo.userId,
    });
    allowEmail(db, ceo.email, createdAt);
    db.prepare(
      "UPDATE people SET jobTitleId = ?, managerId = NULL, userId = ? WHERE id = ?",
    ).run(ceoTitleId, ceoUserId, ceo.id);
    markInvitesAccepted(db, ceo.id);

    for (let i = 1; i <= DIRECTOR_COUNT; i += 1) {
      const email = `director${i}@example.com`;
      const name = `Director ${i}`;
      const username = email;
      const userId = upsertLogin(db, {
        email,
        name,
        username,
        passwordHash,
      });
      const person = {
        id: randomUUID(),
        email,
        name,
        jobTitleId: directorTitleId,
        managerId: ceo.id,
        userId,
      };
      allowEmail(db, email, createdAt);
      insertPerson(db, person);
      directors.push(person);
    }

    const bilalUserId = upsertLogin(db, {
      email: bilal.email,
      name: bilal.name,
      username: bilal.email,
      passwordHash,
      existingUserId: bilal.userId,
    });
    allowEmail(db, bilal.email, createdAt);
    db.prepare(
      "UPDATE people SET jobTitleId = ?, managerId = ?, userId = ? WHERE id = ?",
    ).run(managerTitleId, directors[0].id, bilalUserId, bilal.id);
    markInvitesAccepted(db, bilal.id);
    managers.push({
      id: bilal.id,
      email: bilal.email,
      name: bilal.name,
      managerId: directors[0].id,
    });

    for (let i = 1; i <= MANAGER_COUNT - 1; i += 1) {
      const director = directors[i % DIRECTOR_COUNT];
      const email = `manager${pad(i, 2)}@example.com`;
      const name = `Manager ${pad(i, 2)}`;
      const username = email;
      const userId = upsertLogin(db, {
        email,
        name,
        username,
        passwordHash,
      });
      const person = {
        id: randomUUID(),
        email,
        name,
        jobTitleId: managerTitleId,
        managerId: director.id,
        userId,
      };
      allowEmail(db, email, createdAt);
      insertPerson(db, person);
      managers.push(person);
    }

    const omarUserId = upsertLogin(db, {
      email: omar.email,
      name: omar.name,
      username: omar.email,
      passwordHash,
      existingUserId: omar.userId,
    });
    allowEmail(db, omar.email, createdAt);
    db.prepare(
      "UPDATE people SET jobTitleId = ?, managerId = ?, userId = ? WHERE id = ?",
    ).run(engineerTitleId, bilal.id, omarUserId, omar.id);
    markInvitesAccepted(db, omar.id);

    const saraUserId = upsertLogin(db, {
      email: sara.email,
      name: sara.name,
      username: sara.email,
      passwordHash,
      existingUserId: sara.userId,
    });
    allowEmail(db, sara.email, createdAt);
    db.prepare(
      "UPDATE people SET jobTitleId = ?, managerId = ?, userId = ? WHERE id = ?",
    ).run(engineerTitleId, bilal.id, saraUserId, sara.id);
    markInvitesAccepted(db, sara.id);

    engineers.push(omar, sara);

    const newEngineerCount = ENGINEER_COUNT - 2;
    for (let i = 1; i <= newEngineerCount; i += 1) {
      const manager = managers[(i - 1) % managers.length];
      const email = `engineer${pad(i, 3)}@example.com`;
      const name = `Engineer ${pad(i, 3)}`;
      const username = email;
      const userId = upsertLogin(db, {
        email,
        name,
        username,
        passwordHash,
      });
      const person = {
        id: randomUUID(),
        email,
        name,
        jobTitleId: engineerTitleId,
        managerId: manager.id,
        userId,
      };
      allowEmail(db, email, createdAt);
      insertPerson(db, person);
      engineers.push(person);
    }

    const counts = {
      people: db.prepare("SELECT COUNT(*) AS c FROM people").get().c,
      directors: db
        .prepare(
          "SELECT COUNT(*) AS c FROM people JOIN job_titles ON job_titles.id = people.jobTitleId WHERE job_titles.name = 'Director'",
        )
        .get().c,
      managers: db
        .prepare(
          "SELECT COUNT(*) AS c FROM people JOIN job_titles ON job_titles.id = people.jobTitleId WHERE job_titles.name = 'Manager'",
        )
        .get().c,
      engineers: db
        .prepare(
          "SELECT COUNT(*) AS c FROM people JOIN job_titles ON job_titles.id = people.jobTitleId WHERE job_titles.name = 'Software Engineer'",
        )
        .get().c,
      ceos: db
        .prepare(
          "SELECT COUNT(*) AS c FROM people JOIN job_titles ON job_titles.id = people.jobTitleId WHERE job_titles.name = 'CEO'",
        )
        .get().c,
      roots: db.prepare("SELECT COUNT(*) AS c FROM people WHERE managerId IS NULL").get()
        .c,
      joined: db
        .prepare("SELECT COUNT(*) AS c FROM people WHERE userId IS NOT NULL")
        .get().c,
    };

    if (
      counts.people !== TARGET_PEOPLE ||
      counts.ceos !== 1 ||
      counts.directors !== DIRECTOR_COUNT ||
      counts.managers !== MANAGER_COUNT ||
      counts.engineers !== ENGINEER_COUNT ||
      counts.roots !== 1 ||
      counts.joined !== TARGET_PEOPLE
    ) {
      throw new Error(`Seed counts were wrong: ${JSON.stringify(counts)}`);
    }

    return counts;
  });

  const counts = run();
  db.close();
  return counts;
}

try {
  const counts = seed();
  console.log(
    JSON.stringify(
      {
        ok: true,
        password: TEST_PASSWORD,
        counts,
        sampleLogins: [
          "admin",
          "ceo@example.com",
          "director1@example.com",
          "manager@example.com",
          "manager01@example.com",
          "engineer@example.com",
          "omar@example.com",
          "engineer001@example.com",
        ],
      },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
