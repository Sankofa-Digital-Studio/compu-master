import "server-only";
import { normalizeAllocatedNumber } from "@/lib/studentIdentity";
import { normalizeStudentCode } from "@/lib/interventionAttempt";
import { getFeatureFlags } from "@/lib/featureFlags";

function parseCsv(raw: string | undefined) {
  if (!raw) {
    return [];
  }
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function getPilotCohortConfig() {
  const flags = getFeatureFlags();
  return {
    enforced: flags.pilotCohortEnforced,
    allowedStudentCodes: new Set(
      parseCsv(process.env.PILOT_ALLOWED_STUDENT_CODES).map((code) =>
        normalizeStudentCode(code)
      )
    ),
    allowedAllocatedNumbers: new Set(
      parseCsv(process.env.PILOT_ALLOWED_ALLOCATED_NUMBERS).map((value) =>
        normalizeAllocatedNumber(value)
      )
    ),
  };
}

export function isPilotAllowed(input: { studentCode?: string; allocatedNumber?: string }) {
  const config = getPilotCohortConfig();
  if (!config.enforced) {
    return true;
  }

  const normalizedStudentCode = normalizeStudentCode(input.studentCode ?? "");
  const normalizedAllocated = normalizeAllocatedNumber(input.allocatedNumber ?? "");

  return (
    config.allowedStudentCodes.has(normalizedStudentCode) ||
    config.allowedAllocatedNumbers.has(normalizedAllocated)
  );
}

