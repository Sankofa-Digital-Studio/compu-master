import type { SubjectCode } from "@/lib/interventionAttempt";

export type StudentIdentity = {
  subjectCode: SubjectCode;
  studentCode: string;
  allocatedNumber: string;
  firstName: string;
  lastName: string;
  isActive?: boolean;
  activeDeviceId?: string;
  lastVerifiedAt?: number;
  passphraseConfigured?: boolean;
  updatedAt: number;
};

export function normalizeAllocatedNumber(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function normalizePersonName(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function buildStudentCode(
  subjectCode: SubjectCode,
  allocatedNumber: string
) {
  return `${subjectCode.toUpperCase()}-${normalizeAllocatedNumber(allocatedNumber)}`;
}
