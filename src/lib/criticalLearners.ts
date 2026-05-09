import type { AttemptState, SubjectCode } from "@/lib/interventionAttempt";

export type CriticalLearnerRow = {
  key: string;
  studentCode: string;
  subjectCode: SubjectCode;
  assessmentId: string;
  percent: number | null;
  readiness: string;
};

export function getAttemptPercent(attempt: AttemptState) {
  if (typeof attempt.result?.percent === "number") {
    return attempt.result.percent;
  }
  return attempt.total ? Math.round(((attempt.score ?? 0) / attempt.total) * 100) : null;
}

export function getLatestAttemptByLearner(attempts: AttemptState[]) {
  const latest = new Map<string, AttemptState>();
  for (const attempt of attempts) {
    const subjectCode = (attempt.subjectCode ?? "n5") as SubjectCode;
    const key = `${attempt.studentCode}::${subjectCode}`;
    const existing = latest.get(key);
    const attemptTime = attempt.submittedAt ?? attempt.updatedAt ?? 0;
    const existingTime = existing ? existing.submittedAt ?? existing.updatedAt ?? 0 : -1;
    if (!existing || attemptTime > existingTime) {
      latest.set(key, attempt);
    }
  }
  return latest;
}

export function getCriticalLearnerRows(attempts: AttemptState[]) {
  return Array.from(getLatestAttemptByLearner(attempts).entries())
    .map(([key, attempt]) => {
      const [studentCode, subjectCodeRaw] = key.split("::");
      const subjectCode = subjectCodeRaw as SubjectCode;
      const percent = getAttemptPercent(attempt);
      const readiness = attempt.result?.readinessBand ?? "not_submitted";
      const critical = readiness === "critical" || (percent !== null && percent <= 40);
      if (!critical) {
        return null;
      }
      return {
        key,
        studentCode,
        subjectCode,
        assessmentId: attempt.assessmentId,
        percent,
        readiness,
      } satisfies CriticalLearnerRow;
    })
    .filter((row): row is CriticalLearnerRow => row !== null)
    .sort((left, right) => (left.percent ?? 999) - (right.percent ?? 999));
}
