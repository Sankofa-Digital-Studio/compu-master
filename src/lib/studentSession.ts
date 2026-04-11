import type { SubjectCode } from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";

const STUDENT_CODE_KEY = "student-code";
const LEGACY_N5_STUDENT_CODE_KEY = "n5-student-code";
const SUBJECT_CODE_KEY = "student-subject-code";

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
