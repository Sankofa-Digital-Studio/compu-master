import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import {
  AttemptState,
  normalizeStudentCode,
  type SubjectCode,
} from "@/lib/interventionAttempt";
import {
  getDefaultAssessmentId,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import {
  createDefaultAcademicProfile,
  normalizeAcademicProfile,
  supportsAcademicProfile,
  type AcademicSubjectCode,
  type StudentAcademicProfile,
} from "@/lib/studentPerformance";

export type ReleaseState = {
  subjectCode: SubjectCode;
  studentCode: string;
  releasedAssessmentId: string;
  updatedAt: number;
};

type AttemptDatabase = {
  attempts: Record<string, AttemptState>;
  releases: Record<string, ReleaseState>;
  profiles: Record<string, StudentAcademicProfile>;
};

type StorageMode = "file" | "memory";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "intervention-attempts.json");

declare global {
  var __interventionDb: AttemptDatabase | undefined;
}

function buildAttemptKey(
  studentCode: string,
  subjectCode: SubjectCode,
  assessmentId: string
) {
  return `${normalizeStudentCode(studentCode)}::${subjectCode}::${assessmentId}`;
}

function buildReleaseKey(studentCode: string, subjectCode: SubjectCode) {
  return `${normalizeStudentCode(studentCode)}::${subjectCode}`;
}

function buildProfileKey(studentCode: string, subjectCode: AcademicSubjectCode) {
  return `${normalizeStudentCode(studentCode)}::${subjectCode}`;
}

function getMemoryDb() {
  if (!globalThis.__interventionDb) {
    globalThis.__interventionDb = { attempts: {}, releases: {}, profiles: {} };
  }

  return globalThis.__interventionDb;
}

async function ensureFileDb() {
  await mkdir(dataDir, { recursive: true });

  try {
    await readFile(dbPath, "utf8");
  } catch {
    const initial: AttemptDatabase = { attempts: {}, releases: {}, profiles: {} };
    await writeFile(dbPath, JSON.stringify(initial, null, 2), "utf8");
  }
}

function normalizeAttempt(attempt: AttemptState): AttemptState {
  return {
    ...attempt,
    subjectCode: resolveSubjectCode(attempt.subjectCode, attempt.assessmentId),
  };
}

function normalizeRelease(release: ReleaseState): ReleaseState {
  const subjectCode = resolveSubjectCode(
    release.subjectCode,
    release.releasedAssessmentId
  );

  return {
    ...release,
    subjectCode,
    releasedAssessmentId:
      release.releasedAssessmentId || getDefaultAssessmentId(subjectCode),
  };
}

function normalizeDb(db: AttemptDatabase): AttemptDatabase {
  const attempts = Object.values(db.attempts).reduce<Record<string, AttemptState>>(
    (accumulator, attempt) => {
      const normalizedAttempt = normalizeAttempt(attempt);
      accumulator[
        buildAttemptKey(
          normalizedAttempt.studentCode,
          normalizedAttempt.subjectCode ?? "n5",
          normalizedAttempt.assessmentId
        )
      ] = normalizedAttempt;
      return accumulator;
    },
    {}
  );

  const releases = Object.values(db.releases).reduce<Record<string, ReleaseState>>(
    (accumulator, release) => {
      const normalizedRelease = normalizeRelease(release);
      accumulator[
        buildReleaseKey(normalizedRelease.studentCode, normalizedRelease.subjectCode)
      ] = normalizedRelease;
      return accumulator;
    },
    {}
  );

  const profiles = Object.values(db.profiles ?? {}).reduce<
    Record<string, StudentAcademicProfile>
  >((accumulator, profile) => {
    if (!supportsAcademicProfile(profile.subjectCode)) {
      return accumulator;
    }

    const normalizedProfile = normalizeAcademicProfile(profile);
    accumulator[
      buildProfileKey(normalizedProfile.studentCode, normalizedProfile.subjectCode)
    ] = normalizedProfile;
    return accumulator;
  }, {});

  return { attempts, releases, profiles };
}

async function readDb(): Promise<{ db: AttemptDatabase; mode: StorageMode }> {
  try {
    await ensureFileDb();
    const raw = await readFile(dbPath, "utf8");
    const db = normalizeDb(JSON.parse(raw) as AttemptDatabase);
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
  const subjectCode = resolveSubjectCode(undefined, assessmentId);
  const attempt =
    db.attempts[buildAttemptKey(studentCode, subjectCode, assessmentId)] ??
    db.attempts[`${normalizeStudentCode(studentCode)}::${assessmentId}`] ??
    null;
  return attempt ? normalizeAttempt(attempt) : null;
}

export async function saveAttempt(attempt: AttemptState) {
  const { db, mode } = await readDb();
  const subjectCode = resolveSubjectCode(attempt.subjectCode, attempt.assessmentId);
  const normalizedAttempt: AttemptState = {
    ...attempt,
    subjectCode,
  };
  db.attempts[
    buildAttemptKey(normalizedAttempt.studentCode, subjectCode, normalizedAttempt.assessmentId)
  ] = normalizedAttempt;
  const persistedMode = await writeDb(db);
  return {
    attempt: normalizedAttempt,
    storageMode: mode === "memory" ? persistedMode : persistedMode,
  };
}

export async function listAttempts() {
  const { db } = await readDb();
  return Object.values(db.attempts).map(normalizeAttempt);
}

export async function getRelease(studentCode: string, subjectCode: SubjectCode = "n5") {
  const { db } = await readDb();
  const release =
    db.releases[buildReleaseKey(studentCode, subjectCode)] ??
    db.releases[normalizeStudentCode(studentCode)] ??
    null;
  return release ? normalizeRelease(release) : null;
}

export async function saveRelease(release: ReleaseState) {
  const { db, mode } = await readDb();
  const subjectCode = resolveSubjectCode(
    release.subjectCode,
    release.releasedAssessmentId
  );
  db.releases[buildReleaseKey(release.studentCode, subjectCode)] = {
    ...release,
    subjectCode,
    studentCode: normalizeStudentCode(release.studentCode),
    releasedAssessmentId:
      release.releasedAssessmentId || getDefaultAssessmentId(subjectCode),
  };
  const persistedMode = await writeDb(db);
  return {
    release: db.releases[buildReleaseKey(release.studentCode, subjectCode)],
    storageMode: mode === "memory" ? persistedMode : persistedMode,
  };
}

export async function listReleases() {
  const { db } = await readDb();
  return Object.values(db.releases).map(normalizeRelease);
}

export async function getStudentProfile(
  studentCode: string,
  subjectCode: AcademicSubjectCode
) {
  const { db } = await readDb();
  const normalizedStudentCode = normalizeStudentCode(studentCode);
  const profile =
    db.profiles[buildProfileKey(normalizedStudentCode, subjectCode)] ??
    createDefaultAcademicProfile(subjectCode, normalizedStudentCode);

  return normalizeAcademicProfile({
    ...profile,
    studentCode: normalizedStudentCode,
    subjectCode,
  });
}

export async function saveStudentProfile(profile: StudentAcademicProfile) {
  const { db, mode } = await readDb();
  const normalizedProfile = normalizeAcademicProfile({
    ...profile,
    studentCode: normalizeStudentCode(profile.studentCode),
  });

  db.profiles[
    buildProfileKey(normalizedProfile.studentCode, normalizedProfile.subjectCode)
  ] = normalizedProfile;

  const persistedMode = await writeDb(db);
  return {
    profile: normalizedProfile,
    storageMode: mode === "memory" ? persistedMode : persistedMode,
  };
}

export async function listStudentProfiles() {
  const { db } = await readDb();
  return Object.values(db.profiles ?? {}).map(normalizeAcademicProfile);
}
