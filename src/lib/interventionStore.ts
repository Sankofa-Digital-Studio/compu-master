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

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "intervention-attempts.json");

function buildKey(studentCode: string, assessmentId: string) {
  return `${normalizeStudentCode(studentCode)}::${assessmentId}`;
}

async function ensureDb() {
  await mkdir(dataDir, { recursive: true });
  try {
    await readFile(dbPath, "utf8");
  } catch {
    const initial: AttemptDatabase = { attempts: {}, releases: {} };
    await writeFile(dbPath, JSON.stringify(initial, null, 2), "utf8");
  }
}

async function readDb(): Promise<AttemptDatabase> {
  await ensureDb();
  const raw = await readFile(dbPath, "utf8");
  return JSON.parse(raw) as AttemptDatabase;
}

async function writeDb(db: AttemptDatabase) {
  await writeFile(dbPath, JSON.stringify(db, null, 2), "utf8");
}

export async function getAttempt(studentCode: string, assessmentId: string) {
  const db = await readDb();
  return db.attempts[buildKey(studentCode, assessmentId)] ?? null;
}

export async function saveAttempt(attempt: AttemptState) {
  const db = await readDb();
  db.attempts[buildKey(attempt.studentCode, attempt.assessmentId)] = attempt;
  await writeDb(db);
  return attempt;
}

export async function listAttempts() {
  const db = await readDb();
  return Object.values(db.attempts);
}

export async function getRelease(studentCode: string) {
  const db = await readDb();
  return db.releases[normalizeStudentCode(studentCode)] ?? null;
}

export async function saveRelease(release: ReleaseState) {
  const db = await readDb();
  db.releases[normalizeStudentCode(release.studentCode)] = {
    ...release,
    studentCode: normalizeStudentCode(release.studentCode),
  };
  await writeDb(db);
  return db.releases[normalizeStudentCode(release.studentCode)];
}

export async function listReleases() {
  const db = await readDb();
  return Object.values(db.releases);
}
