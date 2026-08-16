import "server-only";
import { createHash, randomBytes } from "crypto";
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from "fs";
import { readFile } from "fs/promises";
import os from "os";
import path from "path";
import { DatabaseSync } from "node:sqlite";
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
import type {
  TopicArtifactType,
  TopicContentState,
} from "@/lib/topicContentLifecycle";

export type ReleaseState = {
  subjectCode: SubjectCode;
  studentCode: string;
  releasedAssessmentId: string;
  updatedAt: number;
};

export type TeacherSession = {
  token: string;
  expiresAt: number;
  createdAt: number;
  lastSeenAt: number;
};

export type StudentSession = {
  token: string;
  studentCode: string;
  subjectCode: SubjectCode;
  allocatedNumber: string;
  deviceId?: string;
  expiresAt: number;
  createdAt: number;
  lastSeenAt: number;
};

export type SupportAssignmentState = {
  studentCode: string;
  subjectCode: SubjectCode;
  assessmentId: string;
  assetIds: string[];
  note?: string;
  assignedAt: number;
  updatedAt: number;
};

export type InterventionEventActor = "student" | "teacher" | "system";

export type InterventionEvent = {
  id: number;
  eventName: string;
  actor: InterventionEventActor;
  studentCode: string;
  subjectCode: SubjectCode | null;
  assessmentId: string | null;
  metadata: Record<string, string | number | boolean>;
  createdAt: number;
};

export type ScriptUploadState = {
  id: string;
  uploadKind:
    | "script_photo"
    | "memo_rubric"
    | "lecturer_comment"
    | "leak_tags"
    | "semester_review"
    | "semester_marks"
    | "question_bank_archive"
    | "other";
  studentCode: string;
  subjectCode: SubjectCode;
  assessmentCode: string;
  note: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  relativePath: string;
  externalUrl?: string;
  uploadedAt: number;
  uploadedBy: string;
  topicCode?: string;
  sectionCode?: string;
  artifactType?: TopicArtifactType;
  contentState?: TopicContentState;
};

const TOPIC_SECTION_STATES_META_KEY = "topic_section_states_v1";

export type TopicSectionStateRecord = {
  subjectCode: SubjectCode;
  topicCode: string;
  sectionCode: string;
  contentState: TopicContentState;
  updatedAt: number;
  updatedBy: string;
};

type AttemptDatabase = {
  attempts: Record<string, AttemptState>;
  releases: Record<string, ReleaseState>;
  profiles: Record<string, StudentAcademicProfile>;
  identities: Record<string, StudentIdentity>;
  supportAssignments?: Record<string, SupportAssignmentState>;
};

type StorageMode = "file" | "memory";

function resolveWritableDataDir() {
  const configured = process.env.INTERVENTION_DATA_DIR?.trim();
  const candidates = [
    configured || "",
    path.join(process.cwd(), "data"),
    path.join(os.tmpdir(), "computer-master-class"),
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      mkdirSync(candidate, { recursive: true });
      const probeFile = path.join(candidate, ".write-probe");
      writeFileSync(probeFile, "ok", "utf8");
      unlinkSync(probeFile);
      return candidate;
    } catch {
      continue;
    }
  }

  throw new Error("No writable data directory available for intervention store.");
}

const dataDir = resolveWritableDataDir();
const dbPath = path.join(dataDir, "intervention.db");
const legacyDbPath = path.join(dataDir, "intervention-attempts.json");
const uploadDir = path.join(dataDir, "script_uploads");
const TEACHER_SESSION_TTL_SECONDS = 60 * 60 * 8;
const STUDENT_SESSION_TTL_SECONDS = 60 * 60 * 24 * 14;
const DEFAULT_ROSTER_META_KEY = "default_roster_seeded_v3";
const INACTIVE_IDENTITIES_META_KEY = "inactive_identities_v1";
const DEVICE_BINDING_KEY_PREFIX = "device_profile_binding:";
const DEVICE_MISMATCH_ATTEMPT_KEY_PREFIX = "device_profile_mismatch_attempts:";
const DEVICE_REVOKED_KEY_PREFIX = "device_profile_revoked:";
const STUDENT_PASSPHRASE_META_PREFIX = "student_passphrase:";
const PASSPHRASE_EXEMPT_STUDENT_CODES = new Set(["N5-N5THOSO1", "N5-N5MOKOTJO1"]);

function buildPassphraseMetaKey(subjectCode: SubjectCode, studentCode: string) {
  return `${STUDENT_PASSPHRASE_META_PREFIX}${resolveSubjectCode(subjectCode, null)}::${normalizeStudentCode(studentCode)}`;
}

function hashPassphrase(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function validateStudentPassphrase(value: string) {
  const passphrase = value.trim();
  return passphrase.length >= 12 && /[A-Za-z]/.test(passphrase) && /\d/.test(passphrase) && /[^A-Za-z0-9\s]/.test(passphrase);
}

function isPassphraseExempt(subjectCode: SubjectCode, studentCode: string) {
  return PASSPHRASE_EXEMPT_STUDENT_CODES.has(`${resolveSubjectCode(subjectCode, null).toUpperCase()}-${normalizeStudentCode(studentCode)}`);
}
const DEFAULT_ROSTER: Array<{
  subjectCode: SubjectCode;
  allocatedNumber: string;
  firstName: string;
  lastName: string;
}> = [
  { subjectCode: "n5", allocatedNumber: "N5THOSO1", firstName: "Ntula Otto", lastName: "Thoso" },
  { subjectCode: "n5", allocatedNumber: "N5MOKOTJO1", firstName: "Tokelo", lastName: "Mokotjo" },
  { subjectCode: "n5", allocatedNumber: "N5LESENYEHO1", firstName: "Relebohile", lastName: "Lesenyeho" },
  { subjectCode: "n5", allocatedNumber: "N5NKALUSE1", firstName: "Lebohang", lastName: "Nkaluse" },
  { subjectCode: "n5", allocatedNumber: "N5KGWARE1", firstName: "Reabetswe", lastName: "Kgware" },
  { subjectCode: "n5", allocatedNumber: "N5HLELISI1", firstName: "Refilwe", lastName: "Hlelisi" },
  { subjectCode: "n6", allocatedNumber: "N6OTTO1", firstName: "Mr", lastName: "Otto" },
  { subjectCode: "cat", allocatedNumber: "CATOTTO1", firstName: "Mr", lastName: "Otto" },
  { subjectCode: "cat", allocatedNumber: "CATTSHEPANG1", firstName: "Tshepang", lastName: "Learner" },
];

declare global {
  var __interventionSqlDb: DatabaseSync | undefined;
  var __interventionMigrationDone: boolean | undefined;
  var __interventionDefaultRosterSeedDone: boolean | undefined;
}

function getNow() {
  return Date.now();
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function normalizeAttempt(attempt: AttemptState): AttemptState {
  return {
    ...attempt,
    subjectCode: resolveSubjectCode(attempt.subjectCode, attempt.assessmentId),
    studentCode: normalizeStudentCode(attempt.studentCode),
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
    studentCode: normalizeStudentCode(release.studentCode),
    releasedAssessmentId:
      release.releasedAssessmentId || getDefaultAssessmentId(subjectCode),
  };
}

function normalizeIdentity(identity: StudentIdentity): StudentIdentity {
  const subjectCode = resolveSubjectCode(identity.subjectCode, null);
  const allocatedNumber = normalizeAllocatedNumber(identity.allocatedNumber);
  const firstName = normalizePersonName(identity.firstName);
  const lastName = normalizePersonName(identity.lastName);
  const studentCode =
    normalizeStudentCode(identity.studentCode) ||
    buildStudentCode(subjectCode, allocatedNumber);

  return {
    ...identity,
    subjectCode,
    studentCode,
    allocatedNumber,
    firstName,
    lastName,
  };
}

function getDb() {
  if (globalThis.__interventionSqlDb) {
    return globalThis.__interventionSqlDb;
  }

  mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS attempts (
      student_code TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      assessment_id TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (student_code, subject_code, assessment_id)
    );

    CREATE TABLE IF NOT EXISTS releases (
      student_code TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (student_code, subject_code)
    );

    CREATE TABLE IF NOT EXISTS profiles (
      student_code TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (student_code, subject_code)
    );

    CREATE TABLE IF NOT EXISTS identities (
      student_code TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      allocated_number TEXT NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      active_device_id TEXT,
      last_verified_at INTEGER,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (student_code, subject_code)
    );

    CREATE TABLE IF NOT EXISTS teacher_sessions (
      token_hash TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_sessions (
      token_hash TEXT PRIMARY KEY,
      student_code TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      allocated_number TEXT NOT NULL,
      device_id TEXT,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_assignments (
      student_code TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      assessment_id TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (student_code, subject_code, assessment_id)
    );

    CREATE TABLE IF NOT EXISTS intervention_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_name TEXT NOT NULL,
      actor TEXT NOT NULL,
      student_code TEXT NOT NULL,
      subject_code TEXT,
      assessment_id TEXT,
      metadata_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_intervention_events_student_scope
      ON intervention_events (student_code, subject_code, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_intervention_events_created_at
      ON intervention_events (created_at DESC);

    CREATE TABLE IF NOT EXISTS script_uploads (
      id TEXT PRIMARY KEY,
      student_code TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      assessment_code TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      uploaded_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_script_uploads_student_scope
      ON script_uploads (student_code, subject_code, uploaded_at DESC);

    CREATE TABLE IF NOT EXISTS metadata (
      meta_key TEXT PRIMARY KEY,
      meta_value TEXT NOT NULL
    );
  `);

  globalThis.__interventionSqlDb = db;
  return db;
}

function getMetadataValue(metaKey: string) {
  const db = getDb();
  const row = db
    .prepare("SELECT meta_value FROM metadata WHERE meta_key = ?")
    .get(metaKey) as { meta_value: string } | undefined;
  return row?.meta_value ?? null;
}

function setMetadataValue(metaKey: string, metaValue: string) {
  const db = getDb();
  db.prepare(
    `
      INSERT INTO metadata (meta_key, meta_value)
      VALUES (?, ?)
      ON CONFLICT(meta_key)
      DO UPDATE SET meta_value = excluded.meta_value
    `
  ).run(metaKey, metaValue);
}

function buildTopicSectionKey(
  topicCode: string,
  sectionCode: string,
  subjectCode: SubjectCode = "n5"
) {
  return `${resolveSubjectCode(subjectCode, null)}::${topicCode.trim().toLowerCase()}::${sectionCode.trim().toUpperCase()}`;
}

function readTopicSectionStateMap() {
  const raw = getMetadataValue(TOPIC_SECTION_STATES_META_KEY);
  if (!raw) {
    return new Map<string, TopicSectionStateRecord>();
  }
  try {
    const parsed = JSON.parse(raw) as TopicSectionStateRecord[];
    const map = new Map<string, TopicSectionStateRecord>();
    for (const record of parsed) {
      if (!record?.topicCode || !record?.sectionCode || !record?.contentState) {
        continue;
      }
      const subjectCode = resolveSubjectCode(record.subjectCode ?? "n5", null);
      map.set(buildTopicSectionKey(record.topicCode, record.sectionCode, subjectCode), {
        subjectCode,
        topicCode: record.topicCode.trim().toLowerCase(),
        sectionCode: record.sectionCode.trim().toUpperCase(),
        contentState:
          record.contentState === "released" ||
          record.contentState === "ready_for_review" ||
          record.contentState === "draft"
            ? record.contentState
            : "draft",
        updatedAt: Number(record.updatedAt) || getNow(),
        updatedBy: (record.updatedBy ?? "teacher").trim() || "teacher",
      });
    }
    return map;
  } catch {
    return new Map<string, TopicSectionStateRecord>();
  }
}

function writeTopicSectionStateMap(map: Map<string, TopicSectionStateRecord>) {
  const rows = Array.from(map.values()).sort((a, b) => {
    if (a.topicCode === b.topicCode) {
      return a.sectionCode.localeCompare(b.sectionCode);
    }
    return a.topicCode.localeCompare(b.topicCode);
  });
  setMetadataValue(TOPIC_SECTION_STATES_META_KEY, JSON.stringify(rows));
}

function getInactiveIdentityKeySet() {
  const raw = getMetadataValue(INACTIVE_IDENTITIES_META_KEY);
  if (!raw) {
    return new Set<string>();
  }
  try {
    const parsed = JSON.parse(raw) as string[];
    return new Set(parsed.filter(Boolean));
  } catch {
    return new Set<string>();
  }
}

function saveInactiveIdentityKeySet(keys: Set<string>) {
  setMetadataValue(INACTIVE_IDENTITIES_META_KEY, JSON.stringify(Array.from(keys).sort()));
}

function buildIdentityKey(subjectCode: SubjectCode, studentCode: string) {
  return `${resolveSubjectCode(subjectCode, null)}::${normalizeStudentCode(studentCode)}`;
}

function getIdentityRowByAllocatedNumber(
  subjectCode: SubjectCode,
  allocatedNumber: string
) {
  const db = getDb();
  return db
    .prepare(
      `
        SELECT student_code
        FROM identities
        WHERE subject_code = ? AND allocated_number = ?
      `
    )
    .get(resolveSubjectCode(subjectCode, null), normalizeAllocatedNumber(allocatedNumber)) as
    | { student_code: string }
    | undefined;
}

function writeAttemptRow(attempt: AttemptState) {
  const db = getDb();
  const normalized = normalizeAttempt(attempt);

  db.prepare(
    `
      INSERT INTO attempts (student_code, subject_code, assessment_id, payload_json, updated_at)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(student_code, subject_code, assessment_id)
      DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at
    `
  ).run(
    normalized.studentCode,
    normalized.subjectCode,
    normalized.assessmentId,
    JSON.stringify(normalized),
    normalized.updatedAt ?? getNow()
  );

  return normalized;
}

function writeReleaseRow(release: ReleaseState) {
  const db = getDb();
  const normalized = normalizeRelease(release);

  db.prepare(
    `
      INSERT INTO releases (student_code, subject_code, payload_json, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(student_code, subject_code)
      DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at
    `
  ).run(
    normalized.studentCode,
    normalized.subjectCode,
    JSON.stringify(normalized),
    normalized.updatedAt ?? getNow()
  );

  return normalized;
}

function writeProfileRow(profile: StudentAcademicProfile) {
  const db = getDb();
  const normalized = normalizeAcademicProfile({
    ...profile,
    studentCode: normalizeStudentCode(profile.studentCode),
  });

  db.prepare(
    `
      INSERT INTO profiles (student_code, subject_code, payload_json, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(student_code, subject_code)
      DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at
    `
  ).run(
    normalized.studentCode,
    normalized.subjectCode,
    JSON.stringify(normalized),
    normalized.updatedAt ?? getNow()
  );

  return normalized;
}

function writeIdentityRow(identity: StudentIdentity) {
  const db = getDb();
  const normalized = normalizeIdentity(identity);

  db.prepare(
    `
      INSERT INTO identities (
        student_code,
        subject_code,
        allocated_number,
        first_name,
        last_name,
        active_device_id,
        last_verified_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(student_code, subject_code)
      DO UPDATE SET
        allocated_number = excluded.allocated_number,
        first_name = excluded.first_name,
        last_name = excluded.last_name,
        active_device_id = excluded.active_device_id,
        last_verified_at = excluded.last_verified_at,
        updated_at = excluded.updated_at
    `
  ).run(
    normalized.studentCode,
    normalized.subjectCode,
    normalized.allocatedNumber,
    normalized.firstName,
    normalized.lastName,
    normalized.activeDeviceId ?? null,
    normalized.lastVerifiedAt ?? null,
    normalized.updatedAt ?? getNow()
  );

  return normalized;
}

function normalizeSupportAssignment(
  assignment: SupportAssignmentState
): SupportAssignmentState {
  return {
    ...assignment,
    studentCode: normalizeStudentCode(assignment.studentCode),
    subjectCode: resolveSubjectCode(assignment.subjectCode, assignment.assessmentId),
    assetIds: Array.from(
      new Set(
        (assignment.assetIds ?? [])
          .map((assetId) => assetId.trim())
          .filter(Boolean)
      )
    ),
    note: assignment.note?.trim() ?? "",
  };
}

function writeSupportAssignmentRow(assignment: SupportAssignmentState) {
  const db = getDb();
  const normalized = normalizeSupportAssignment(assignment);

  db.prepare(
    `
      INSERT INTO support_assignments (
        student_code,
        subject_code,
        assessment_id,
        payload_json,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(student_code, subject_code, assessment_id)
      DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at
    `
  ).run(
    normalized.studentCode,
    normalized.subjectCode,
    normalized.assessmentId,
    JSON.stringify(normalized),
    normalized.updatedAt ?? getNow()
  );

  return normalized;
}

function ensureDefaultRosterSeeded() {
  if (globalThis.__interventionDefaultRosterSeedDone) {
    return;
  }

  if (getMetadataValue(DEFAULT_ROSTER_META_KEY)) {
    globalThis.__interventionDefaultRosterSeedDone = true;
    return;
  }

  const db = getDb();
  db.exec("BEGIN IMMEDIATE TRANSACTION");

  try {
    const n5RosterCodes = DEFAULT_ROSTER
      .filter((student) => student.subjectCode === "n5")
      .map((student) => buildStudentCode("n5", student.allocatedNumber));
    const n5Placeholders = n5RosterCodes.map(() => "?").join(", ");
    if (n5RosterCodes.length) {
      db.prepare(
        `DELETE FROM identities WHERE subject_code = ? AND student_code NOT IN (${n5Placeholders})`
      ).run("n5", ...n5RosterCodes);
      db.prepare(
        `DELETE FROM student_sessions WHERE subject_code = ? AND student_code NOT IN (${n5Placeholders})`
      ).run("n5", ...n5RosterCodes);
    }

    for (const student of DEFAULT_ROSTER) {
      const subjectCode = resolveSubjectCode(student.subjectCode, null);
      const allocatedNumber = normalizeAllocatedNumber(student.allocatedNumber);
      const studentCode = buildStudentCode(subjectCode, allocatedNumber);
      const exists = db
        .prepare(
          `
            SELECT 1
            FROM identities
            WHERE student_code = ? AND subject_code = ?
          `
        )
        .get(studentCode, subjectCode) as { 1: number } | undefined;

      if (exists) {
        continue;
      }

      writeIdentityRow({
        studentCode,
        subjectCode,
        allocatedNumber,
        firstName: student.firstName,
        lastName: student.lastName,
        updatedAt: getNow(),
      });
    }

    setMetadataValue(DEFAULT_ROSTER_META_KEY, String(getNow()));
    db.exec("COMMIT");
    globalThis.__interventionDefaultRosterSeedDone = true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

async function ensureLegacyMigration() {
  if (globalThis.__interventionMigrationDone) {
    ensureDefaultRosterSeeded();
    return;
  }

  if (getMetadataValue("legacy_json_migrated_at")) {
    globalThis.__interventionMigrationDone = true;
    ensureDefaultRosterSeeded();
    return;
  }

  if (!existsSync(legacyDbPath)) {
    setMetadataValue("legacy_json_migrated_at", String(getNow()));
    globalThis.__interventionMigrationDone = true;
    ensureDefaultRosterSeeded();
    return;
  }

  const raw = await readFile(legacyDbPath, "utf8");
  const payload = JSON.parse(raw) as Partial<AttemptDatabase>;
  const attempts = Object.values(payload.attempts ?? {});
  const releases = Object.values(payload.releases ?? {});
  const profiles = Object.values(payload.profiles ?? {});
  const identities = Object.values(payload.identities ?? {});
  const supportAssignments = Object.values(payload.supportAssignments ?? {});

  const db = getDb();
  db.exec("BEGIN IMMEDIATE TRANSACTION");

  try {
    for (const attempt of attempts) {
      writeAttemptRow(attempt);
    }

    for (const release of releases) {
      writeReleaseRow(release);
    }

    for (const profile of profiles) {
      if (supportsAcademicProfile(resolveSubjectCode(profile.subjectCode, null))) {
        writeProfileRow(profile);
      }
    }

    for (const identity of identities) {
      writeIdentityRow(identity);
    }

    for (const assignment of supportAssignments) {
      writeSupportAssignmentRow(assignment);
    }

    setMetadataValue("legacy_json_migrated_at", String(getNow()));
    db.exec("COMMIT");
    globalThis.__interventionMigrationDone = true;
    ensureDefaultRosterSeeded();
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function clearExpiredSessions() {
  const db = getDb();
  const now = getNow();
  db.prepare("DELETE FROM teacher_sessions WHERE expires_at <= ?").run(now);
  db.prepare("DELETE FROM student_sessions WHERE expires_at <= ?").run(now);
}

function normalizeEventMetadata(
  value: Record<string, unknown> | undefined
): Record<string, string | number | boolean> {
  if (!value) {
    return {};
  }

  return Object.entries(value).reduce<Record<string, string | number | boolean>>(
    (accumulator, [key, item]) => {
      if (
        typeof item === "string" ||
        typeof item === "number" ||
        typeof item === "boolean"
      ) {
        accumulator[key] = item;
      }

      return accumulator;
    },
    {}
  );
}

function normalizeEventName(eventName: string) {
  return eventName.trim().slice(0, 120);
}

function normalizeScriptUpload(upload: ScriptUploadState): ScriptUploadState {
  const externalUrl = upload.externalUrl?.trim();
  const topicCode = upload.topicCode?.trim().toLowerCase();
  const sectionCode = upload.sectionCode?.trim().toUpperCase();
  return {
    ...upload,
    id: upload.id.trim(),
    uploadKind:
    upload.uploadKind === "script_photo" ||
    upload.uploadKind === "memo_rubric" ||
    upload.uploadKind === "lecturer_comment" ||
    upload.uploadKind === "leak_tags" ||
    upload.uploadKind === "semester_review" ||
    upload.uploadKind === "semester_marks" ||
    upload.uploadKind === "question_bank_archive" ||
    upload.uploadKind === "other"
        ? upload.uploadKind
        : "other",
    studentCode: normalizeStudentCode(upload.studentCode),
    subjectCode: resolveSubjectCode(upload.subjectCode, null),
    assessmentCode: upload.assessmentCode.trim().slice(0, 120) || "unspecified",
    note: upload.note.trim().slice(0, 1000),
    originalFileName: upload.originalFileName.trim().slice(0, 255),
    mimeType: upload.mimeType.trim().slice(0, 120),
    relativePath: upload.relativePath.trim(),
    externalUrl: externalUrl ? externalUrl.slice(0, 2000) : undefined,
    uploadedBy: upload.uploadedBy.trim().slice(0, 120) || "teacher",
    sizeBytes: Math.max(0, Math.floor(upload.sizeBytes)),
    topicCode: topicCode ? topicCode.slice(0, 40) : undefined,
    sectionCode: sectionCode ? sectionCode.slice(0, 20) : undefined,
    artifactType:
      upload.artifactType === "guide" ||
      upload.artifactType === "worked_example" ||
      upload.artifactType === "challenge_test" ||
      upload.artifactType === "unknown"
        ? upload.artifactType
        : undefined,
    contentState:
      upload.contentState === "draft" ||
      upload.contentState === "ready_for_review" ||
      upload.contentState === "released"
        ? upload.contentState
        : undefined,
  };
}

function buildDeviceBindingKey(deviceId: string) {
  return `${DEVICE_BINDING_KEY_PREFIX}${deviceId}`;
}

function buildDeviceMismatchAttemptKey(deviceId: string) {
  return `${DEVICE_MISMATCH_ATTEMPT_KEY_PREFIX}${deviceId}`;
}

function buildDeviceRevokedKey(deviceId: string) {
  return `${DEVICE_REVOKED_KEY_PREFIX}${deviceId}`;
}

function normalizeDeviceId(deviceId?: string) {
  return (deviceId ?? "").trim().slice(0, 200);
}

function getDeviceBinding(deviceId: string) {
  const raw = getMetadataValue(buildDeviceBindingKey(deviceId));
  if (!raw) {
    return null;
  }

  const [studentCodeRaw, subjectCodeRaw] = raw.split("|");
  const studentCode = normalizeStudentCode(studentCodeRaw ?? "");
  if (!studentCode) {
    return null;
  }

  return {
    studentCode,
    subjectCode: resolveSubjectCode(subjectCodeRaw, null),
  };
}

function saveDeviceBinding(deviceId: string, studentCode: string, subjectCode: SubjectCode) {
  setMetadataValue(
    buildDeviceBindingKey(deviceId),
    `${normalizeStudentCode(studentCode)}|${resolveSubjectCode(subjectCode, null)}`
  );
}

function resetDeviceMismatchAttempts(deviceId: string) {
  setMetadataValue(buildDeviceMismatchAttemptKey(deviceId), "0");
}

function incrementDeviceMismatchAttempt(deviceId: string) {
  const current = Number(getMetadataValue(buildDeviceMismatchAttemptKey(deviceId)) ?? "0");
  const next = Number.isFinite(current) ? current + 1 : 1;
  setMetadataValue(buildDeviceMismatchAttemptKey(deviceId), String(next));
  return next;
}

function isDeviceRevoked(deviceId: string) {
  return getMetadataValue(buildDeviceRevokedKey(deviceId)) === "1";
}

function revokeDevice(deviceId: string) {
  setMetadataValue(buildDeviceRevokedKey(deviceId), "1");
}

function clearDeviceRevocation(deviceId: string) {
  setMetadataValue(buildDeviceRevokedKey(deviceId), "0");
}

function revokeStudentSessionsByDevice(deviceId: string) {
  const db = getDb();
  db.prepare("DELETE FROM student_sessions WHERE device_id = ?").run(deviceId);
}

export async function getStorageMode(): Promise<StorageMode> {
  await ensureLegacyMigration();
  return "file";
}

export async function getAttempt(studentCode: string, assessmentId: string) {
  await ensureLegacyMigration();
  const db = getDb();
  const normalizedStudentCode = normalizeStudentCode(studentCode);
  const subjectCode = resolveSubjectCode(undefined, assessmentId);

  const row = db
    .prepare(
      `
        SELECT payload_json
        FROM attempts
        WHERE student_code = ? AND subject_code = ? AND assessment_id = ?
      `
    )
    .get(normalizedStudentCode, subjectCode, assessmentId) as
    | { payload_json: string }
    | undefined;

  if (!row) {
    return null;
  }

  return normalizeAttempt(JSON.parse(row.payload_json) as AttemptState);
}

export async function saveAttempt(attempt: AttemptState) {
  await ensureLegacyMigration();
  const normalized = writeAttemptRow(attempt);
  return { attempt: normalized, storageMode: "file" as const };
}

export async function listAttempts() {
  await ensureLegacyMigration();
  const db = getDb();
  const rows = db
    .prepare("SELECT payload_json FROM attempts ORDER BY updated_at DESC")
    .all() as Array<{ payload_json: string }>;
  return rows.map((row) => normalizeAttempt(JSON.parse(row.payload_json) as AttemptState));
}

export async function getRelease(studentCode: string, subjectCode: SubjectCode = "n5") {
  await ensureLegacyMigration();
  const db = getDb();
  const normalizedStudentCode = normalizeStudentCode(studentCode);
  const normalizedSubject = resolveSubjectCode(subjectCode, null);

  const row = db
    .prepare(
      `
        SELECT payload_json
        FROM releases
        WHERE student_code = ? AND subject_code = ?
      `
    )
    .get(normalizedStudentCode, normalizedSubject) as
    | { payload_json: string }
    | undefined;

  if (!row) {
    return null;
  }

  return normalizeRelease(JSON.parse(row.payload_json) as ReleaseState);
}

export async function saveRelease(release: ReleaseState) {
  await ensureLegacyMigration();
  const normalized = writeReleaseRow(release);
  return { release: normalized, storageMode: "file" as const };
}

export async function listReleases() {
  await ensureLegacyMigration();
  const db = getDb();
  const rows = db
    .prepare("SELECT payload_json FROM releases ORDER BY updated_at DESC")
    .all() as Array<{ payload_json: string }>;
  return rows.map((row) => normalizeRelease(JSON.parse(row.payload_json) as ReleaseState));
}

export async function listSupportAssignments(filters?: {
  studentCode?: string;
  subjectCode?: SubjectCode;
  assessmentId?: string;
}) {
  await ensureLegacyMigration();
  const db = getDb();

  const whereClauses: string[] = [];
  const values: Array<string> = [];

  if (filters?.studentCode) {
    whereClauses.push("student_code = ?");
    values.push(normalizeStudentCode(filters.studentCode));
  }

  if (filters?.subjectCode) {
    whereClauses.push("subject_code = ?");
    values.push(resolveSubjectCode(filters.subjectCode, filters.assessmentId ?? null));
  }

  if (filters?.assessmentId) {
    whereClauses.push("assessment_id = ?");
    values.push(filters.assessmentId);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(" AND ")}` : "";
  const query = `
    SELECT payload_json
    FROM support_assignments
    ${whereSql}
    ORDER BY updated_at DESC
  `;

  const rows = db.prepare(query).all(...values) as Array<{ payload_json: string }>;
  return rows.map((row) =>
    normalizeSupportAssignment(JSON.parse(row.payload_json) as SupportAssignmentState)
  );
}

export async function getSupportAssignment(
  studentCode: string,
  subjectCode: SubjectCode,
  assessmentId: string
) {
  const items = await listSupportAssignments({
    studentCode,
    subjectCode,
    assessmentId,
  });

  return items[0] ?? null;
}

export async function saveSupportAssignment(assignment: SupportAssignmentState) {
  await ensureLegacyMigration();
  const normalized = writeSupportAssignmentRow(assignment);
  return { assignment: normalized, storageMode: "file" as const };
}

export async function deleteSupportAssignment(
  studentCode: string,
  subjectCode: SubjectCode,
  assessmentId: string
) {
  await ensureLegacyMigration();
  const db = getDb();

  db.prepare(
    `
      DELETE FROM support_assignments
      WHERE student_code = ? AND subject_code = ? AND assessment_id = ?
    `
  ).run(
    normalizeStudentCode(studentCode),
    resolveSubjectCode(subjectCode, assessmentId),
    assessmentId
  );

  return { storageMode: "file" as const };
}

export async function getStudentProfile(
  studentCode: string,
  subjectCode: AcademicSubjectCode
) {
  await ensureLegacyMigration();
  const db = getDb();
  const normalizedStudentCode = normalizeStudentCode(studentCode);
  const normalizedSubject = resolveSubjectCode(subjectCode, null) as AcademicSubjectCode;

  const row = db
    .prepare(
      `
        SELECT payload_json
        FROM profiles
        WHERE student_code = ? AND subject_code = ?
      `
    )
    .get(normalizedStudentCode, normalizedSubject) as
    | { payload_json: string }
    | undefined;

  if (!row) {
    return normalizeAcademicProfile(
      createDefaultAcademicProfile(normalizedSubject, normalizedStudentCode)
    );
  }

  return normalizeAcademicProfile(
    JSON.parse(row.payload_json) as StudentAcademicProfile
  );
}

export async function saveStudentProfile(profile: StudentAcademicProfile) {
  await ensureLegacyMigration();
  const normalized = writeProfileRow(profile);
  return { profile: normalized, storageMode: "file" as const };
}

export async function listStudentProfiles() {
  await ensureLegacyMigration();
  const db = getDb();
  const rows = db
    .prepare("SELECT payload_json FROM profiles ORDER BY updated_at DESC")
    .all() as Array<{ payload_json: string }>;
  return rows.map((row) =>
    normalizeAcademicProfile(JSON.parse(row.payload_json) as StudentAcademicProfile)
  );
}

export async function listStudentIdentities(subjectCode?: SubjectCode) {
  await ensureLegacyMigration();
  const db = getDb();
  const normalizedSubject = subjectCode
    ? resolveSubjectCode(subjectCode, null)
    : undefined;

  const rows = normalizedSubject
    ? (db
        .prepare(
          `
            SELECT
              student_code,
              subject_code,
              allocated_number,
              first_name,
              last_name,
              active_device_id,
              last_verified_at,
              updated_at
            FROM identities
            WHERE subject_code = ?
            ORDER BY subject_code, allocated_number, last_name, first_name
          `
        )
        .all(normalizedSubject) as Array<{
        student_code: string;
        subject_code: SubjectCode;
        allocated_number: string;
        first_name: string;
        last_name: string;
        active_device_id: string | null;
        last_verified_at: number | null;
        updated_at: number;
      }>)
    : (db
        .prepare(
          `
            SELECT
              student_code,
              subject_code,
              allocated_number,
              first_name,
              last_name,
              active_device_id,
              last_verified_at,
              updated_at
            FROM identities
            ORDER BY subject_code, allocated_number, last_name, first_name
          `
        )
        .all() as Array<{
        student_code: string;
        subject_code: SubjectCode;
        allocated_number: string;
        first_name: string;
        last_name: string;
        active_device_id: string | null;
        last_verified_at: number | null;
        updated_at: number;
      }>);

  const inactiveKeys = getInactiveIdentityKeySet();
  return rows.map((row) => {
    const normalizedSubjectCode = resolveSubjectCode(row.subject_code, null);
    const normalizedStudentCode = normalizeStudentCode(row.student_code);
    const key = buildIdentityKey(normalizedSubjectCode, normalizedStudentCode);
    return {
      subjectCode: normalizedSubjectCode,
      studentCode: normalizedStudentCode,
      allocatedNumber: normalizeAllocatedNumber(row.allocated_number),
      firstName: normalizePersonName(row.first_name),
      lastName: normalizePersonName(row.last_name),
      isActive: !inactiveKeys.has(key),
      activeDeviceId: row.active_device_id ?? undefined,
      lastVerifiedAt: row.last_verified_at ?? undefined,
      updatedAt: row.updated_at,
    };
  });
}

export async function setStudentIdentityActiveState(
  entries: Array<{ subjectCode: SubjectCode; studentCode: string }>,
  isActive: boolean
) {
  await ensureLegacyMigration();
  const inactiveKeys = getInactiveIdentityKeySet();

  for (const entry of entries) {
    const key = buildIdentityKey(entry.subjectCode, entry.studentCode);
    if (isActive) {
      inactiveKeys.delete(key);
    } else {
      inactiveKeys.add(key);
    }
  }

  saveInactiveIdentityKeySet(inactiveKeys);
}

export async function reactivateAllStudentIdentities() {
  await ensureLegacyMigration();
  saveInactiveIdentityKeySet(new Set<string>());
}

export async function rotateStudentIdentityAccessCode(input: {
  subjectCode: SubjectCode;
  studentCode: string;
  nextAllocatedNumber: string;
  rotatedBy: string;
}) {
  await ensureLegacyMigration();
  const subjectCode = resolveSubjectCode(input.subjectCode, null);
  const studentCode = normalizeStudentCode(input.studentCode);
  const nextAllocatedNumber = normalizeAllocatedNumber(input.nextAllocatedNumber);
  const existing = await getStudentIdentity(studentCode, subjectCode);

  if (!existing) {
    throw new Error("student_identity_not_found");
  }
  if (!nextAllocatedNumber) {
    throw new Error("next_access_code_required");
  }

  const conflicting = getIdentityRowByAllocatedNumber(subjectCode, nextAllocatedNumber);
  if (conflicting && normalizeStudentCode(conflicting.student_code) !== studentCode) {
    throw new Error("access_code_already_allocated");
  }

  const rotated = writeIdentityRow({
    ...existing,
    allocatedNumber: nextAllocatedNumber,
    activeDeviceId: undefined,
    lastVerifiedAt: undefined,
    updatedAt: getNow(),
  });

  await saveInterventionEvent({
    eventName: "access_code_rotated",
    actor: "teacher",
    studentCode,
    subjectCode,
    metadata: {
      previousAllocatedNumber: existing.allocatedNumber,
      nextAllocatedNumber,
      rotatedBy: input.rotatedBy,
    },
  });

  return rotated;
}

export async function detectDuplicateStudentIdentities() {
  const identities = await listStudentIdentities();
  const groups = new Map<string, StudentIdentity[]>();

  for (const identity of identities) {
    const nameKey = `${identity.subjectCode}::${normalizePersonName(
      identity.firstName
    ).toLowerCase()}::${normalizePersonName(identity.lastName).toLowerCase()}`;
    const bucket = groups.get(nameKey) ?? [];
    bucket.push(identity);
    groups.set(nameKey, bucket);
  }

  const duplicates = Array.from(groups.values())
    .filter((group) => group.length > 1)
    .map((group) => {
      const canonical = [...group].sort((left, right) => {
        if (right.allocatedNumber.length !== left.allocatedNumber.length) {
          return right.allocatedNumber.length - left.allocatedNumber.length;
        }
        return right.updatedAt - left.updatedAt;
      })[0];

      const legacy = group.filter(
        (identity) => identity.studentCode !== canonical.studentCode
      );
      return {
        subjectCode: canonical.subjectCode,
        canonical,
        legacy,
      };
    });

  return duplicates;
}

export async function deactivateLegacyDuplicateIdentities() {
  const duplicates = await detectDuplicateStudentIdentities();
  const toDeactivate = duplicates.flatMap((item) =>
    item.legacy.map((identity) => ({
      subjectCode: identity.subjectCode,
      studentCode: identity.studentCode,
    }))
  );

  if (toDeactivate.length > 0) {
    await setStudentIdentityActiveState(toDeactivate, false);
  }

  return {
    duplicateGroupCount: duplicates.length,
    deactivatedCount: toDeactivate.length,
    deactivated: toDeactivate,
  };
}

export async function listActiveStudentIdentities(subjectCode?: SubjectCode) {
  const identities = await listStudentIdentities(subjectCode);
  return identities.filter((identity) => identity.isActive !== false);
}

export async function getStudentIdentity(
  studentCode: string,
  subjectCode: SubjectCode
) {
  await ensureLegacyMigration();
  const db = getDb();
  const normalizedStudentCode = normalizeStudentCode(studentCode);
  const normalizedSubjectCode = resolveSubjectCode(subjectCode, null);

  const row = db
    .prepare(
      `
        SELECT
          student_code,
          subject_code,
          allocated_number,
          first_name,
          last_name,
          active_device_id,
          last_verified_at,
          updated_at
        FROM identities
        WHERE student_code = ? AND subject_code = ?
      `
    )
    .get(normalizedStudentCode, normalizedSubjectCode) as
    | {
        student_code: string;
        subject_code: SubjectCode;
        allocated_number: string;
        first_name: string;
        last_name: string;
        active_device_id: string | null;
        last_verified_at: number | null;
        updated_at: number;
      }
    | undefined;

  if (!row) {
    return null;
  }

  return {
    subjectCode: resolveSubjectCode(row.subject_code, null),
    studentCode: normalizeStudentCode(row.student_code),
    allocatedNumber: normalizeAllocatedNumber(row.allocated_number),
    firstName: normalizePersonName(row.first_name),
    lastName: normalizePersonName(row.last_name),
    activeDeviceId: row.active_device_id ?? undefined,
    lastVerifiedAt: row.last_verified_at ?? undefined,
    updatedAt: row.updated_at,
  };
}

export function getStudentPassphraseStatus(subjectCode: SubjectCode, studentCode: string) {
  if (isPassphraseExempt(subjectCode, studentCode)) return { required: false, configured: false, changes: 0 };
  const raw = getMetadataValue(buildPassphraseMetaKey(subjectCode, studentCode));
  if (!raw) return { required: true, configured: false, changes: 0 };
  try {
    const parsed = JSON.parse(raw) as { hash?: string; changes?: number };
    return { required: true, configured: Boolean(parsed.hash), changes: Number(parsed.changes) || 0 };
  } catch {
    return { required: true, configured: false, changes: 0 };
  }
}

export async function setStudentPassphrase(input: {
  subjectCode: SubjectCode;
  studentCode: string;
  currentAccessCode: string;
  passphrase: string;
}) {
  await ensureLegacyMigration();
  const identity = await getStudentIdentity(input.studentCode, input.subjectCode);
  if (!identity) throw new Error("student_identity_not_found");
  if (!validateStudentPassphrase(input.passphrase)) throw new Error("passphrase_policy_failed");
  const status = getStudentPassphraseStatus(identity.subjectCode, identity.studentCode);
  if (status.changes >= 3) throw new Error("passphrase_change_limit_reached");
  const supplied = input.currentAccessCode.trim();
  const validCurrent = status.configured
    ? hashPassphrase(supplied) === JSON.parse(getMetadataValue(buildPassphraseMetaKey(identity.subjectCode, identity.studentCode))!).hash
    : normalizeAllocatedNumber(supplied) === identity.allocatedNumber;
  if (!validCurrent) throw new Error("invalid_access_code");
  setMetadataValue(buildPassphraseMetaKey(identity.subjectCode, identity.studentCode), JSON.stringify({ hash: hashPassphrase(input.passphrase.trim()), changes: status.changes + 1 }));
  getDb().prepare("DELETE FROM student_sessions WHERE student_code = ? AND subject_code = ?").run(identity.studentCode, identity.subjectCode);
  await saveInterventionEvent({ eventName: "student_passphrase_changed", actor: "student", studentCode: identity.studentCode, subjectCode: identity.subjectCode, metadata: { changes: status.changes + 1, sessionsRevoked: true } });
  return identity;
}
export async function claimStudentIdentity(payload: {
  subjectCode: SubjectCode;
  allocatedNumber: string;
  accessCode?: string;
  firstName?: string;
  lastName?: string;
  studentCode?: string;
  deviceId?: string;
  verificationLastName?: string;
  verificationAllocatedNumber?: string;
  allowDeviceOverride?: boolean;
}) {
  await ensureLegacyMigration();

  const subjectCode = resolveSubjectCode(payload.subjectCode, null);
  const allocatedNumber = normalizeAllocatedNumber(payload.allocatedNumber);
  const suppliedAccessCode = (payload.accessCode ?? "").trim();
  const accessCode = normalizeAllocatedNumber(suppliedAccessCode);
  const existingByAllocatedNumber = getIdentityRowByAllocatedNumber(
    subjectCode,
    allocatedNumber
  );
  const studentCode =
    normalizeStudentCode(payload.studentCode ?? "") ||
    normalizeStudentCode(existingByAllocatedNumber?.student_code ?? "") ||
    buildStudentCode(subjectCode, allocatedNumber);
  const deviceId = normalizeDeviceId(payload.deviceId);
  const allowDeviceOverride = Boolean(payload.allowDeviceOverride);
  const now = getNow();

  if (deviceId && !allowDeviceOverride) {
    if (isDeviceRevoked(deviceId)) {
      throw new Error("device_access_revoked");
    }

    const binding = getDeviceBinding(deviceId);
    if (
      binding &&
      (binding.studentCode !== studentCode || binding.subjectCode !== subjectCode)
    ) {
      const attempts = incrementDeviceMismatchAttempt(deviceId);
      const remainingAttempts = Math.max(0, 2 - attempts);

      await saveInterventionEvent({
        eventName:
          remainingAttempts > 0
            ? "device_profile_mismatch_warning"
            : "device_profile_mismatch_revoked",
        actor: "system",
        studentCode: binding.studentCode,
        subjectCode: binding.subjectCode,
        metadata: {
          attemptedStudentCode: studentCode,
          attemptedSubjectCode: subjectCode,
          deviceId,
          attempts,
          remainingAttempts,
        },
      });

      if (remainingAttempts <= 0) {
        revokeDevice(deviceId);
        revokeStudentSessionsByDevice(deviceId);
        throw new Error("device_access_revoked");
      }

      throw new Error(`device_profile_mismatch:${remainingAttempts}`);
    }
  }
  if (deviceId && allowDeviceOverride) {
    clearDeviceRevocation(deviceId);
  }

  const existing = await getStudentIdentity(studentCode, subjectCode);

  if (existing) {
    if (!allowDeviceOverride) {
      if (!accessCode) {
        throw new Error("access_code_required");
      }

      const passphraseStatus = getStudentPassphraseStatus(existing.subjectCode, existing.studentCode);
      const validAccessCode = passphraseStatus.configured
        ? hashPassphrase(suppliedAccessCode) === JSON.parse(getMetadataValue(buildPassphraseMetaKey(existing.subjectCode, existing.studentCode))!).hash
        : accessCode === existing.allocatedNumber;
      if (!validAccessCode) {
        throw new Error("invalid_access_code");
      }
    }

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
      !allowDeviceOverride &&
      !verificationPassed
    ) {
      throw new Error("verification_required");
    }

    const identity = writeIdentityRow({
      ...existing,
      activeDeviceId: deviceId || existing.activeDeviceId,
      lastVerifiedAt: deviceId ? now : existing.lastVerifiedAt,
      updatedAt: now,
    });

    if (deviceId) {
      saveDeviceBinding(deviceId, identity.studentCode, identity.subjectCode);
      resetDeviceMismatchAttempts(deviceId);
      if (allowDeviceOverride) {
        clearDeviceRevocation(deviceId);
      }
    }

    return { identity, storageMode: "file" as const, requiresPassphraseChange: getStudentPassphraseStatus(identity.subjectCode, identity.studentCode).required && !getStudentPassphraseStatus(identity.subjectCode, identity.studentCode).configured };
  }

  const firstName = normalizePersonName(payload.firstName ?? "");
  const lastName = normalizePersonName(payload.lastName ?? "");

  if (!firstName || !allocatedNumber) {
    throw new Error("registration_fields_required");
  }

  const created = writeIdentityRow({
    subjectCode,
    studentCode,
    allocatedNumber,
    firstName,
    lastName,
    activeDeviceId: deviceId || undefined,
    lastVerifiedAt: deviceId ? now : undefined,
    updatedAt: now,
  });

  if (deviceId) {
    saveDeviceBinding(deviceId, created.studentCode, created.subjectCode);
    resetDeviceMismatchAttempts(deviceId);
    if (allowDeviceOverride) {
      clearDeviceRevocation(deviceId);
    }
  }

  return { identity: created, storageMode: "file" as const };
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
      accessCode: payload.allocatedNumber,
      firstName: payload.firstName,
      lastName: payload.lastName,
    });
    results.push(claimed.identity);
  }

  return results;
}

export async function createTeacherSession(
  ttlSeconds = TEACHER_SESSION_TTL_SECONDS
): Promise<TeacherSession> {
  await ensureLegacyMigration();
  clearExpiredSessions();

  const token = randomBytes(32).toString("hex");
  const now = getNow();
  const expiresAt = now + ttlSeconds * 1000;
  const tokenHash = hashToken(token);
  const db = getDb();

  db.prepare(
    `
      INSERT INTO teacher_sessions (token_hash, created_at, expires_at, last_seen_at)
      VALUES (?, ?, ?, ?)
    `
  ).run(tokenHash, now, expiresAt, now);

  return { token, createdAt: now, expiresAt, lastSeenAt: now };
}

export async function isTeacherSessionValid(token?: string) {
  if (!token) {
    return false;
  }

  await ensureLegacyMigration();
  clearExpiredSessions();
  const db = getDb();
  const tokenHash = hashToken(token);

  const row = db
    .prepare(
      `
        SELECT expires_at
        FROM teacher_sessions
        WHERE token_hash = ?
      `
    )
    .get(tokenHash) as { expires_at: number } | undefined;

  if (!row || row.expires_at <= getNow()) {
    return false;
  }

  db.prepare("UPDATE teacher_sessions SET last_seen_at = ? WHERE token_hash = ?").run(
    getNow(),
    tokenHash
  );
  return true;
}

export async function revokeTeacherSession(token?: string) {
  if (!token) {
    return false;
  }

  await ensureLegacyMigration();
  const db = getDb();
  const tokenHash = hashToken(token);
  const result = db
    .prepare("DELETE FROM teacher_sessions WHERE token_hash = ?")
    .run(tokenHash);
  return result.changes > 0;
}

export async function createStudentSession(
  identity: Pick<StudentIdentity, "studentCode" | "subjectCode" | "allocatedNumber">,
  deviceId?: string,
  ttlSeconds = STUDENT_SESSION_TTL_SECONDS
): Promise<StudentSession> {
  await ensureLegacyMigration();
  clearExpiredSessions();

  const token = randomBytes(32).toString("hex");
  const now = getNow();
  const expiresAt = now + ttlSeconds * 1000;
  const tokenHash = hashToken(token);
  const db = getDb();

  db.prepare(
    `
      INSERT INTO student_sessions (
        token_hash,
        student_code,
        subject_code,
        allocated_number,
        device_id,
        created_at,
        expires_at,
        last_seen_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `
  ).run(
    tokenHash,
    normalizeStudentCode(identity.studentCode),
    resolveSubjectCode(identity.subjectCode, null),
    normalizeAllocatedNumber(identity.allocatedNumber),
    deviceId ?? null,
    now,
    expiresAt,
    now
  );

  return {
    token,
    studentCode: normalizeStudentCode(identity.studentCode),
    subjectCode: resolveSubjectCode(identity.subjectCode, null),
    allocatedNumber: normalizeAllocatedNumber(identity.allocatedNumber),
    deviceId,
    createdAt: now,
    expiresAt,
    lastSeenAt: now,
  };
}

export async function getStudentSession(token?: string): Promise<StudentSession | null> {
  if (!token) {
    return null;
  }

  await ensureLegacyMigration();
  clearExpiredSessions();
  const db = getDb();
  const tokenHash = hashToken(token);
  const now = getNow();

  const row = db
    .prepare(
      `
        SELECT
          student_code,
          subject_code,
          allocated_number,
          device_id,
          created_at,
          expires_at,
          last_seen_at
        FROM student_sessions
        WHERE token_hash = ?
      `
    )
    .get(tokenHash) as
    | {
        student_code: string;
        subject_code: SubjectCode;
        allocated_number: string;
        device_id: string | null;
        created_at: number;
        expires_at: number;
        last_seen_at: number;
      }
    | undefined;

  if (!row || row.expires_at <= now) {
    return null;
  }

  db.prepare("UPDATE student_sessions SET last_seen_at = ? WHERE token_hash = ?").run(
    now,
    tokenHash
  );

  return {
    token,
    studentCode: normalizeStudentCode(row.student_code),
    subjectCode: resolveSubjectCode(row.subject_code, null),
    allocatedNumber: normalizeAllocatedNumber(row.allocated_number),
    deviceId: row.device_id ?? undefined,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    lastSeenAt: now,
  };
}

export async function revokeStudentSession(token?: string) {
  if (!token) {
    return false;
  }

  await ensureLegacyMigration();
  const db = getDb();
  const tokenHash = hashToken(token);
  const result = db
    .prepare("DELETE FROM student_sessions WHERE token_hash = ?")
    .run(tokenHash);
  return result.changes > 0;
}

export async function saveInterventionEvent(event: {
  eventName: string;
  actor: InterventionEventActor;
  studentCode: string;
  subjectCode?: SubjectCode | null;
  assessmentId?: string | null;
  metadata?: Record<string, unknown>;
  createdAt?: number;
}) {
  await ensureLegacyMigration();
  const db = getDb();
  const eventName = normalizeEventName(event.eventName);
  const studentCode = normalizeStudentCode(event.studentCode);

  if (!eventName || !studentCode) {
    throw new Error("event_name_and_student_code_required");
  }

  const subjectCode =
    event.subjectCode === null || typeof event.subjectCode === "undefined"
      ? null
      : resolveSubjectCode(event.subjectCode, event.assessmentId ?? null);
  const assessmentId = event.assessmentId?.trim() ? event.assessmentId.trim() : null;
  const metadata = normalizeEventMetadata(event.metadata);
  const createdAt = event.createdAt ?? getNow();

  const result = db
    .prepare(
      `
        INSERT INTO intervention_events (
          event_name,
          actor,
          student_code,
          subject_code,
          assessment_id,
          metadata_json,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `
    )
    .run(
      eventName,
      event.actor,
      studentCode,
      subjectCode,
      assessmentId,
      JSON.stringify(metadata),
      createdAt
    );

  return {
    id: Number(result.lastInsertRowid),
    eventName,
    actor: event.actor,
    studentCode,
    subjectCode,
    assessmentId,
    metadata,
    createdAt,
  } satisfies InterventionEvent;
}

export async function listInterventionEvents(filters?: {
  studentCode?: string;
  subjectCode?: SubjectCode;
  assessmentId?: string;
  limit?: number;
}) {
  await ensureLegacyMigration();
  const db = getDb();
  const whereClauses: string[] = [];
  const values: Array<string | number> = [];

  if (filters?.studentCode) {
    whereClauses.push("student_code = ?");
    values.push(normalizeStudentCode(filters.studentCode));
  }

  if (filters?.subjectCode) {
    whereClauses.push("subject_code = ?");
    values.push(resolveSubjectCode(filters.subjectCode, filters.assessmentId ?? null));
  }

  if (filters?.assessmentId) {
    whereClauses.push("assessment_id = ?");
    values.push(filters.assessmentId);
  }

  const limit =
    typeof filters?.limit === "number" && Number.isFinite(filters.limit)
      ? Math.max(1, Math.min(500, Math.floor(filters.limit)))
      : 200;

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(" AND ")}` : "";
  const query = `
    SELECT
      id,
      event_name,
      actor,
      student_code,
      subject_code,
      assessment_id,
      metadata_json,
      created_at
    FROM intervention_events
    ${whereSql}
    ORDER BY created_at DESC
    LIMIT ?
  `;

  values.push(limit);
  const rows = db.prepare(query).all(...values) as Array<{
    id: number;
    event_name: string;
    actor: InterventionEventActor;
    student_code: string;
    subject_code: SubjectCode | null;
    assessment_id: string | null;
    metadata_json: string;
    created_at: number;
  }>;

  return rows.map((row) => ({
    id: row.id,
    eventName: row.event_name,
    actor: row.actor,
    studentCode: normalizeStudentCode(row.student_code),
    subjectCode: row.subject_code
      ? resolveSubjectCode(row.subject_code, row.assessment_id ?? null)
      : null,
    assessmentId: row.assessment_id,
    metadata: normalizeEventMetadata(
      JSON.parse(row.metadata_json) as Record<string, unknown>
    ),
    createdAt: row.created_at,
  }));
}

export function getScriptUploadDirectory() {
  mkdirSync(uploadDir, { recursive: true });
  return uploadDir;
}

export async function saveScriptUpload(upload: ScriptUploadState) {
  await ensureLegacyMigration();
  const db = getDb();
  const normalized = normalizeScriptUpload(upload);

  db.prepare(
    `
      INSERT INTO script_uploads (
        id,
        student_code,
        subject_code,
        assessment_code,
        payload_json,
        uploaded_at
      )
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id)
      DO UPDATE SET payload_json = excluded.payload_json, uploaded_at = excluded.uploaded_at
    `
  ).run(
    normalized.id,
    normalized.studentCode,
    normalized.subjectCode,
    normalized.assessmentCode,
    JSON.stringify(normalized),
    normalized.uploadedAt
  );

  return { upload: normalized, storageMode: "file" as const };
}

export async function listScriptUploads(filters?: {
  studentCode?: string;
  subjectCode?: SubjectCode;
  assessmentCode?: string;
  uploadKind?: ScriptUploadState["uploadKind"];
  limit?: number;
}) {
  await ensureLegacyMigration();
  const db = getDb();
  const whereClauses: string[] = [];
  const values: Array<string | number> = [];

  if (filters?.studentCode) {
    whereClauses.push("student_code = ?");
    values.push(normalizeStudentCode(filters.studentCode));
  }

  if (filters?.subjectCode) {
    whereClauses.push("subject_code = ?");
    values.push(resolveSubjectCode(filters.subjectCode, null));
  }

  if (filters?.assessmentCode) {
    whereClauses.push("assessment_code = ?");
    values.push(filters.assessmentCode.trim());
  }

  if (filters?.uploadKind) {
    whereClauses.push("json_extract(payload_json, '$.uploadKind') = ?");
    values.push(filters.uploadKind);
  }

  const limit =
    typeof filters?.limit === "number" && Number.isFinite(filters.limit)
      ? Math.max(1, Math.min(300, Math.floor(filters.limit)))
      : 120;
  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(" AND ")}` : "";
  const query = `
    SELECT payload_json
    FROM script_uploads
    ${whereSql}
    ORDER BY uploaded_at DESC
    LIMIT ?
  `;
  values.push(limit);

  const rows = db.prepare(query).all(...values) as Array<{ payload_json: string }>;
  return rows.map((row) =>
    normalizeScriptUpload(JSON.parse(row.payload_json) as ScriptUploadState)
  );
}

export async function getScriptUpload(id: string) {
  await ensureLegacyMigration();
  const db = getDb();
  const row = db
    .prepare(
      `
        SELECT payload_json
        FROM script_uploads
        WHERE id = ?
      `
    )
    .get(id.trim()) as { payload_json: string } | undefined;

  if (!row) {
    return null;
  }

  return normalizeScriptUpload(JSON.parse(row.payload_json) as ScriptUploadState);
}

export async function listTopicSectionStates() {
  await ensureLegacyMigration();
  return Array.from(readTopicSectionStateMap().values());
}

export async function setTopicSectionState(input: {
  subjectCode?: SubjectCode;
  topicCode: string;
  sectionCode: string;
  contentState: TopicContentState;
  updatedBy: string;
}) {
  await ensureLegacyMigration();
  const map = readTopicSectionStateMap();
  const subjectCode = resolveSubjectCode(input.subjectCode ?? "n5", null);
  const key = buildTopicSectionKey(input.topicCode, input.sectionCode, subjectCode);
  const record: TopicSectionStateRecord = {
    subjectCode,
    topicCode: input.topicCode.trim().toLowerCase(),
    sectionCode: input.sectionCode.trim().toUpperCase(),
    contentState: input.contentState,
    updatedAt: getNow(),
    updatedBy: input.updatedBy.trim() || "teacher",
  };
  map.set(key, record);
  writeTopicSectionStateMap(map);
  return record;
}

export async function getTopicSectionState(
  topicCode: string,
  sectionCode: string,
  subjectCode: SubjectCode = "n5"
) {
  await ensureLegacyMigration();
  const map = readTopicSectionStateMap();
  return map.get(buildTopicSectionKey(topicCode, sectionCode, subjectCode)) ?? null;
}
