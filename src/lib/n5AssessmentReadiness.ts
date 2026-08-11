import type { LeakCode } from "@/lib/interventionAttempt";
import {
  getCourseworkSummary,
  type StudentAcademicProfile,
} from "@/lib/studentPerformance";

export const N5_INTERNAL_QUALIFICATION_THRESHOLD = 40;
export const N5_ASSESSMENT_WEIGHTS = {
  assignment_1: 20,
  test_1: 30,
  internal_exam: 50,
} as const;

export type N5AssessmentReadinessStatus =
  | "qualified"
  | "on_track"
  | "still_possible"
  | "urgent_intervention"
  | "not_yet_qualified";

export type N5AssessmentReadiness = {
  thresholdPercent: number;
  securedWeight: number;
  completedWeight: number;
  internalExamPending: boolean;
  qualifiesForDhetExam: boolean;
  status: N5AssessmentReadinessStatus;
  label: string;
  marksNeededInInternalExam: number;
  interventionRoute: string;
  interventionReason: string;
  evidenceRequired: string[];
};

const leakInterventionRoutes: Partial<Record<LeakCode, string>> = {
  EXCEL_FUNCTIONS: "Excel formula/function remediation before the next timed proof.",
  EXCEL_REFERENCING: "Paper formula proof and reference tracing before Excel execution.",
  WORD_LAYOUT: "Word paper-inspection checklist before layout rebuild.",
  MAIL_MERGE: "Mail-merge sequence proof: source, fields, preview, finish, verify.",
  PRINT_OUTPUT: "Output-control checklist: file name, preview, pages, print settings.",
  FILE_MGMT: "File-control remediation: folder, filename, extension, upload evidence.",
  INSTRUCTION_CONTROL: "Instruction-control drill: command verbs, constraints, output evidence.",
  TIME_DISCIPLINE: "Timed micro-practice with checkpoint stops and final verification.",
  SCREENSHOT_EVIDENCE: "Verification evidence: predict, execute, inspect, capture proof, submit.",
};

function topLeakRoute(leakCounts?: Partial<Record<LeakCode, number>>) {
  const topLeak = Object.entries(leakCounts ?? {})
    .sort((left, right) => (right[1] ?? 0) - (left[1] ?? 0))[0]?.[0] as LeakCode | undefined;

  if (!topLeak) {
    return "Baseline remediation: complete one proof task and one reflection before progression.";
  }

  return leakInterventionRoutes[topLeak] ?? `Target current top leak: ${topLeak}.`;
}

export function evaluateN5AssessmentReadiness(
  profile: StudentAcademicProfile,
  leakCounts?: Partial<Record<LeakCode, number>>
): N5AssessmentReadiness {
  const coursework = getCourseworkSummary({ ...profile, subjectCode: "n5" });
  const internalExam = coursework.tasks.find((task) => task.code === "internal_exam");
  const internalExamPending = internalExam?.status === "pending";
  const marksNeededInInternalExam = internalExamPending
    ? Math.max(0, Number((((N5_INTERNAL_QUALIFICATION_THRESHOLD - coursework.securedWeight) / N5_ASSESSMENT_WEIGHTS.internal_exam) * 100).toFixed(1)))
    : 0;
  const canStillQualify = internalExamPending
    ? coursework.securedWeight + N5_ASSESSMENT_WEIGHTS.internal_exam >= N5_INTERNAL_QUALIFICATION_THRESHOLD
    : coursework.qualifiesForExternal;

  let status: N5AssessmentReadinessStatus;
  let label: string;
  let interventionReason: string;

  if (coursework.qualifiesForExternal) {
    status = "qualified";
    label = "Qualified for DHET exam entry";
    interventionReason = "Internal coursework is already at or above 40 percent.";
  } else if (internalExamPending && marksNeededInInternalExam <= 40) {
    status = "on_track";
    label = "On track if internal exam is controlled";
    interventionReason = `Needs ${marksNeededInInternalExam}% in the internal exam, which is achievable if method and verification remain stable.`;
  } else if (internalExamPending && canStillQualify && marksNeededInInternalExam <= 100) {
    status = "still_possible";
    label = "Still possible, intervention required";
    interventionReason = `Needs ${marksNeededInInternalExam}% in the internal exam. The next support must target the top leak before the internal exam.`;
  } else if (internalExamPending) {
    status = "urgent_intervention";
    label = "Urgent intervention before internal exam";
    interventionReason = "Even the remaining internal exam window is under severe pressure; lecturer intervention is required before release.";
  } else {
    status = "not_yet_qualified";
    label = "Not yet qualified across internal tasks";
    interventionReason = "The three internal tasks are complete but below the 40 percent threshold; lecturer review is required.";
  }

  return {
    thresholdPercent: N5_INTERNAL_QUALIFICATION_THRESHOLD,
    securedWeight: coursework.securedWeight,
    completedWeight: coursework.completedWeight,
    internalExamPending,
    qualifiesForDhetExam: coursework.qualifiesForExternal,
    status,
    label,
    marksNeededInInternalExam,
    interventionRoute: topLeakRoute(leakCounts),
    interventionReason,
    evidenceRequired: [
      "Assignment/Test/Internal converted mark evidence",
      "Top leak profile or baseline proof task",
      "Remediation action selected from the dominant leak",
      "Lecturer review note before DHET readiness sign-off",
    ],
  };
}



