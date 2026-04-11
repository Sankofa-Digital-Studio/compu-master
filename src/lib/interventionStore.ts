import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { AttemptState, normalizeStudentCode } from "@/lib/interventionAttempt";

export type ReleaseState = {
  studentCode: string;
  releasedAssessmentId: string;
  updatedAt: number;
};

type AttemptDatabase = {
  attempts: Record<string, AttemptState>;
  releases: Record<string, ReleaseState>;
};

type StorageMode = "file" | "memory";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "intervention-attempts.json");

declare global {
  var __interventionDb: AttemptDatabase | undefined;
}

function buildKey(studentCode: string, assessmentId: string) {
  return `${normalizeStudentCode(studentCode)}::${assessmentId}`;
}

function getMemoryDb() {
  if (!globalThis.__interventionDb) {
    globalThis.__interventionDb = { attempts: {}, releases: {} };
  }

  return globalThis.__interventionDb;
}

async function ensureFileDb() {
  await mkdir(dataDir, { recursive: true });

  try {
    await readFile(dbPath, "utf8");
  } catch {
    const initial: AttemptDatabase = { attempts: {}, releases: {} };
    await writeFile(dbPath, JSON.stringify(initial, null, 2), "utf8");
  }
}

async function readDb(): Promise<{ db: AttemptDatabase; mode: StorageMode }> {
  try {
    await ensureFileDb();
    const raw = await readFile(dbPath, "utf8");
    const db = JSON.parse(raw) as AttemptDatabase;
    globalThis.__interventionDb = db;
    return { db, mode: "file" };
  } catch {
    return { db: getMemoryDb(), mode: "memory" };
  }
}

async function writeDb(db: AttemptDatabase) {
  globalThis.__interventionDb = db;

  try {
    await writeFile(dbPath, JSON.stringify(db, null, 2), "utf8");
    return "file" as const;
  } catch {
    return "memory" as const;
  }
}

export async function getStorageMode() {
  const { mode } = await readDb();
  return mode;
}

export async function getAttempt(studentCode: string, assessmentId: string) {
  const { db } = await readDb();
  return db.attempts[buildKey(studentCode, assessmentId)] ?? null;
}

export async function saveAttempt(attempt: AttemptState) {
  const { db, mode } = await readDb();
  db.attempts[buildKey(attempt.studentCode, attempt.assessmentId)] = attempt;
  const persistedMode = await writeDb(db);
  return { attempt, storageMode: mode === "memory" ? persistedMode : persistedMode };
}

export async function listAttempts() {
  const { db } = await readDb();
  return Object.values(db.attempts);
}

export async function getRelease(studentCode: string) {
  const { db } = await readDb();
  return db.releases[normalizeStudentCode(studentCode)] ?? null;
}

export async function saveRelease(release: ReleaseState) {
  const { db, mode } = await readDb();
  db.releases[normalizeStudentCode(release.studentCode)] = {
    ...release,
    studentCode: normalizeStudentCode(release.studentCode),
  };
  const persistedMode = await writeDb(db);
  return {
    release: db.releases[normalizeStudentCode(release.studentCode)],
    storageMode: mode === "memory" ? persistedMode : persistedMode,
  };
}

export async function listReleases() {
  const { db } = await readDb();
  return Object.values(db.releases);
}
