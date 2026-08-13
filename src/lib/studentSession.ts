import type { SubjectCode } from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import type { StudentIdentity } from "@/lib/studentIdentity";

const STUDENT_CODE_KEY = "student-code";
const LEGACY_N5_STUDENT_CODE_KEY = "n5-student-code";
const SUBJECT_CODE_KEY = "student-subject-code";
const STUDENT_DEVICE_ID_KEY = "student-device-id";
const STUDENT_NAME_KEY = "student-full-name";
const STUDENT_ALLOCATED_NUMBER_KEY = "student-allocated-number";
const STUDENT_SESSION_EVENT = "student-session-change";
const STUDENT_HINT_PREFIX = "student-hint";
const STUDENT_NEXT_ALLOWED_PREFIXES = [
  "/dashboard",
  "/exam",
  "/practice",
  "/resources",
];

function emitStudentSessionChange() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(STUDENT_SESSION_EVENT));
}

export function subscribeToStudentSession(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleStorage = () => onStoreChange();
  const handleSessionChange = () => onStoreChange();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STUDENT_SESSION_EVENT, handleSessionChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STUDENT_SESSION_EVENT, handleSessionChange);
  };
}

export function readStoredStudentCode() {
  if (typeof window === "undefined") {
    return "";
  }

  return (
    window.localStorage.getItem(STUDENT_CODE_KEY) ??
    window.localStorage.getItem(LEGACY_N5_STUDENT_CODE_KEY) ??
    ""
  );
}

export function writeStoredStudentCode(studentCode: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STUDENT_CODE_KEY, studentCode);
  window.localStorage.setItem(LEGACY_N5_STUDENT_CODE_KEY, studentCode);
  emitStudentSessionChange();
}

export function clearStoredStudentIdentity() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(STUDENT_CODE_KEY);
  window.localStorage.removeItem(LEGACY_N5_STUDENT_CODE_KEY);
  window.localStorage.removeItem(STUDENT_NAME_KEY);
  window.localStorage.removeItem(STUDENT_ALLOCATED_NUMBER_KEY);
  emitStudentSessionChange();
}

export function readStoredSubjectCode(): SubjectCode {
  if (typeof window === "undefined") {
    return "n5";
  }

  return resolveSubjectCode(window.localStorage.getItem(SUBJECT_CODE_KEY), null);
}

export function readStoredSubjectCodeOptional(): SubjectCode | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(SUBJECT_CODE_KEY);
  if (raw === "cat" || raw === "n5" || raw === "n6") {
    return raw;
  }

  return null;
}

export function writeStoredSubjectCode(subjectCode: SubjectCode) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(SUBJECT_CODE_KEY, subjectCode);
  emitStudentSessionChange();
}
export function clearStoredSubjectCode() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(SUBJECT_CODE_KEY);
  emitStudentSessionChange();
}

export function readStoredStudentName() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(STUDENT_NAME_KEY) ?? "";
}

export function writeStoredStudentName(studentName: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STUDENT_NAME_KEY, studentName);
  emitStudentSessionChange();
}

export function readStoredAllocatedNumber() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(STUDENT_ALLOCATED_NUMBER_KEY) ?? "";
}

export function writeStoredAllocatedNumber(value: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STUDENT_ALLOCATED_NUMBER_KEY, value);
  emitStudentSessionChange();
}

function fallbackNextPath(subjectCode: SubjectCode) {
  return `/dashboard?subject=${encodeURIComponent(subjectCode)}`;
}

function deriveAllocatedNumber(studentCode: string, subjectCode: SubjectCode) {
  const normalizedPrefix = `${subjectCode.toUpperCase()}-`;
  return studentCode.toUpperCase().startsWith(normalizedPrefix)
    ? studentCode.slice(normalizedPrefix.length).trim()
    : "";
}

export function sanitizeStudentNextPath(
  nextPath: string | null | undefined,
  subjectCode: SubjectCode
) {
  if (!nextPath) {
    return fallbackNextPath(subjectCode);
  }

  const base =
    typeof window === "undefined" ? "https://student.local" : window.location.origin;

  try {
    const url = new URL(nextPath, base);
    if (url.origin !== base) {
      return fallbackNextPath(subjectCode);
    }

    const isAllowed = STUDENT_NEXT_ALLOWED_PREFIXES.some((prefix) =>
      url.pathname.startsWith(prefix)
    );
    if (!isAllowed) {
      return fallbackNextPath(subjectCode);
    }

    if (!url.searchParams.has("subject")) {
      url.searchParams.set("subject", subjectCode);
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallbackNextPath(subjectCode);
  }
}

export function buildStudentAccessHref(
  subjectCode: SubjectCode,
  nextPath?: string | null
) {
  const url = new URL(
    "/students",
    typeof window === "undefined" ? "https://student.local" : window.location.origin
  );
  url.searchParams.set("subject", subjectCode);
  url.searchParams.set("next", sanitizeStudentNextPath(nextPath, subjectCode));
  return `${url.pathname}${url.search}`;
}

export function getCurrentStudentNextPath(subjectCode: SubjectCode) {
  if (typeof window === "undefined") {
    return fallbackNextPath(subjectCode);
  }

  return sanitizeStudentNextPath(
    `${window.location.pathname}${window.location.search}${window.location.hash}`,
    subjectCode
  );
}

export function redirectToStudentAccess(
  subjectCode: SubjectCode,
  nextPath?: string | null
) {
  if (typeof window === "undefined") {
    return;
  }

  window.location.href = buildStudentAccessHref(subjectCode, nextPath);
}

function writeStoredIdentity(identity: StudentIdentity) {
  writeStoredStudentCode(identity.studentCode);
  writeStoredSubjectCode(identity.subjectCode);
  writeStoredStudentName(
    [identity.firstName, identity.lastName].filter(Boolean).join(" ").trim()
  );
  writeStoredAllocatedNumber(identity.allocatedNumber);
}

export async function ensureStudentServerSession() {
  if (typeof window === "undefined") {
    return false;
  }

  const studentCode = readStoredStudentCode().trim();
  const subjectCode = readStoredSubjectCode();
  const allocatedNumber =
    readStoredAllocatedNumber().trim() || deriveAllocatedNumber(studentCode, subjectCode);

  if (!studentCode || !allocatedNumber) {
    return false;
  }

  try {
    const sessionResponse = await fetch("/api/intervention/student-session", {
      method: "GET",
      cache: "no-store",
    });
    if (sessionResponse.ok) {
      const payload = (await sessionResponse.json()) as {
        active?: boolean;
        session?: { studentCode?: string; subjectCode?: SubjectCode };
      };
      if (
        payload.active &&
        payload.session?.studentCode === studentCode &&
        payload.session?.subjectCode === subjectCode
      ) {
        return true;
      }

      if (payload.active && payload.session?.studentCode) {
        return false;
      }
    }
  } catch {
    // Continue to the claim endpoint; it is the source of truth for rebuilding the cookie.
  }

  try {
    const response = await fetch("/api/intervention/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subjectCode,
        allocatedNumber,
        accessCode: allocatedNumber,
        studentCode,
        deviceId: readOrCreateDeviceId(),
        verificationAllocatedNumber: allocatedNumber,
      }),
    });
    const payload = (await response.json()) as { identity?: StudentIdentity };
    if (!response.ok || !payload.identity) {
      return false;
    }

    writeStoredIdentity(payload.identity);
    return true;
  } catch {
    return false;
  }
}

export async function recoverStudentAccessOrRedirect(
  subjectCode: SubjectCode,
  nextPath?: string | null,
  options?: { reloadOnRecovery?: boolean }
) {
  const recovered = await ensureStudentServerSession();
  if (recovered) {
    if (options?.reloadOnRecovery && typeof window !== "undefined") {
      window.location.reload();
    }
    return true;
  }

  redirectToStudentAccess(subjectCode, nextPath);
  return false;
}

export function readOrCreateDeviceId() {
  if (typeof window === "undefined") {
    return "";
  }

  const existing = window.localStorage.getItem(STUDENT_DEVICE_ID_KEY);
  if (existing) {
    return existing;
  }

  const created =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `device-${Date.now()}`;
  window.localStorage.setItem(STUDENT_DEVICE_ID_KEY, created);
  return created;
}

function buildStudentHintKey(
  hintId: string,
  studentCode: string,
  subjectCode: SubjectCode
) {
  return `${STUDENT_HINT_PREFIX}:${hintId}:${studentCode}:${subjectCode}`;
}

export function hasSeenStudentHint(
  hintId: string,
  studentCode: string,
  subjectCode: SubjectCode
) {
  if (typeof window === "undefined" || !studentCode) {
    return false;
  }

  return (
    window.localStorage.getItem(
      buildStudentHintKey(hintId, studentCode, subjectCode)
    ) === "1"
  );
}

export function markStudentHintSeen(
  hintId: string,
  studentCode: string,
  subjectCode: SubjectCode
) {
  if (typeof window === "undefined" || !studentCode) {
    return;
  }

  window.localStorage.setItem(
    buildStudentHintKey(hintId, studentCode, subjectCode),
    "1"
  );
}
