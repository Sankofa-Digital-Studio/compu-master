import type { SubjectCode } from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";

const STUDENT_CODE_KEY = "student-code";
const LEGACY_N5_STUDENT_CODE_KEY = "n5-student-code";
const SUBJECT_CODE_KEY = "student-subject-code";
const STUDENT_DEVICE_ID_KEY = "student-device-id";
const STUDENT_NAME_KEY = "student-full-name";
const STUDENT_ALLOCATED_NUMBER_KEY = "student-allocated-number";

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
}

export function clearStoredStudentIdentity() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(STUDENT_CODE_KEY);
  window.localStorage.removeItem(LEGACY_N5_STUDENT_CODE_KEY);
  window.localStorage.removeItem(STUDENT_NAME_KEY);
  window.localStorage.removeItem(STUDENT_ALLOCATED_NUMBER_KEY);
}

export function readStoredSubjectCode(): SubjectCode {
  if (typeof window === "undefined") {
    return "n5";
  }

  return resolveSubjectCode(window.localStorage.getItem(SUBJECT_CODE_KEY), null);
}

export function writeStoredSubjectCode(subjectCode: SubjectCode) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(SUBJECT_CODE_KEY, subjectCode);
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
