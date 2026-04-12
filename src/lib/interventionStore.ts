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
import {
  buildStudentCode,
  normalizeAllocatedNumber,
  normalizePersonName,
  type StudentIdentity,
} from "@/lib/studentIdentity";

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
  identities: Record<string, StudentIdentity>;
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

function buildIdentityKey(studentCode: string, subjectCode: SubjectCode) {
  return `${normalizeStudentCode(studentCode)}::${subjectCode}`;
}

function getMemoryDb() {
  if (!globalThis.__interventionDb) {
    globalThis.__interventionDb = {
      attempts: {},
      releases: {},
      profiles: {},
      identities: {},
    };
  }

  return globalThis.__interventionDb;
}

async function ensureFileDb() {
  await mkdir(dataDir, { recursive: true });

  try {
    await readFile(dbPath, "utf8");
  } catch {
    const initial: AttemptDatabase = {
      attempts: {},
      releases: {},
      profiles: {},
      identities: {},
    };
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

  const identities = Object.values(db.identities ?? {}).reduce<
    Record<string, StudentIdentity>
  >((accumulator, identity) => {
    const subjectCode = resolveSubjectCode(identity.subjectCode, null);
    const allocatedNumber = normalizeAllocatedNumber(identity.allocatedNumber);
    const firstName = normalizePersonName(identity.firstName);
    const lastName = normalizePersonName(identity.lastName);
    const studentCode =
      normalizeStudentCode(identity.studentCode) ||
      buildStudentCode(subjectCode, allocatedNumber);

    accumulator[buildIdentityKey(studentCode, subjectCode)] = {
      ...identity,
      subjectCode,
      studentCode,
      allocatedNumber,
      firstName,
      lastName,
    };
    return accumulator;
  }, {});

  return { attempts, releases, profiles, identities };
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

export async function listStudentIdentities(subjectCode?: SubjectCode) {
  const { db } = await readDb();
  const identities = Object.values(db.identities ?? {});

  return identities
    .filter((identity) =>
      subjectCode ? identity.subjectCode === subjectCode : true
    )
    .sort((a, b) =>
      `${a.subjectCode}-${a.allocatedNumber}-${a.lastName}-${a.firstName}`.localeCompare(
        `${b.subjectCode}-${b.allocatedNumber}-${b.lastName}-${b.firstName}`
      )
    );
}

export async function getStudentIdentity(
  studentCode: string,
  subjectCode: SubjectCode
) {
  const { db } = await readDb();
  return (
    db.identities[buildIdentityKey(studentCode, subjectCode)] ??
    null
  );
}

export async function claimStudentIdentity(payload: {
  subjectCode: SubjectCode;
  allocatedNumber: string;
  firstName?: string;
  lastName?: string;
  studentCode?: string;
  deviceId?: string;
  verificationLastName?: string;
  verificationAllocatedNumber?: string;
}) {
  const { db, mode } = await readDb();
  const subjectCode = resolveSubjectCode(payload.subjectCode, null);
  const allocatedNumber = normalizeAllocatedNumber(payload.allocatedNumber);
  const studentCode =
    normalizeStudentCode(payload.studentCode ?? "") ||
    buildStudentCode(subjectCode, allocatedNumber);
  const existing = db.identities[buildIdentityKey(studentCode, subjectCode)] ?? null;

  if (existing) {
    const verificationLastName = normalizePersonName(
      payload.verificationLastName ?? ""
    ).toLowerCase();
    const verificationAllocatedNumber = normalizeAllocatedNumber(
      payload.verificationAllocatedNumber ?? ""
    );
    const verificationPassed =
      verificationLastName === existing.lastName.toLowerCase() &&
      verificationAllocatedNumber === existing.allocatedNumber;

    if (
      payload.deviceId &&
      existing.activeDeviceId &&
      existing.activeDeviceId !== payload.deviceId &&
      !verificationPassed
    ) {
      throw new Error("verification_required");
    }

    db.identities[buildIdentityKey(studentCode, subjectCode)] = {
      ...existing,
      activeDeviceId: payload.deviceId ?? existing.activeDeviceId,
      lastVerifiedAt: payload.deviceId ? Date.now() : existing.lastVerifiedAt,
      updatedAt: Date.now(),
    };
  } else {
    const firstName = normalizePersonName(payload.firstName ?? "");
    const lastName = normalizePersonName(payload.lastName ?? "");

    if (!firstName || !lastName || !allocatedNumber) {
      throw new Error("registration_fields_required");
    }

    db.identities[buildIdentityKey(studentCode, subjectCode)] = {
      subjectCode,
      studentCode,
      allocatedNumber,
      firstName,
      lastName,
      activeDeviceId: payload.deviceId,
      lastVerifiedAt: payload.deviceId ? Date.now() : undefined,
      updatedAt: Date.now(),
    };
  }

  const persistedMode = await writeDb(db);
  return {
    identity: db.identities[buildIdentityKey(studentCode, subjectCode)],
    storageMode: mode === "memory" ? persistedMode : persistedMode,
  };
}

export async function bulkClaimStudentIdentities(
  payloads: Array<{
    subjectCode: SubjectCode;
    allocatedNumber: string;
    firstName: string;
    lastName: string;
  }>
) {
  const results: StudentIdentity[] = [];

  for (const payload of payloads) {
    const claimed = await claimStudentIdentity({
      subjectCode: payload.subjectCode,
      allocatedNumber: payload.allocatedNumber,
      firstName: payload.firstName,
      lastName: payload.lastName,
    });
    results.push(claimed.identity);
  }

  return results;
}
