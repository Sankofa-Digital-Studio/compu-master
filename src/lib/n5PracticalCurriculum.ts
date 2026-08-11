import n5PracticalCurriculumData from "@/data/n5PracticalCurriculum.json";

export type N5ProofTaskType =
  | "paper_formula_proof"
  | "paper_inspection_checklist"
  | "true_false_correction"
  | "pbq_practical"
  | "timed_execution"
  | "final_evidence_upload";

export type N5RemediationCategory =
  | "memory_recall"
  | "paper_inspection"
  | "formula_logic"
  | "file_control"
  | "word_layout"
  | "excel_functions"
  | "instruction_control"
  | "time_discipline"
  | "verification_discipline";

export type N5AssessmentMilestoneCode =
  | "assignment_1"
  | "test_1"
  | "internal_exam";

export type N5AssessmentMilestone = {
  code: N5AssessmentMilestoneCode;
  title: string;
  rawTotal: number;
  weightPercent: number;
};

export type N5CurriculumSession = {
  classNo: 1 | 2 | 3;
  focus: string;
  targetSkill: string;
  reasoningRequirement: string;
  proofTask: string;
  lmsExtensionTask: string;
  remediationRule: string;
  n6TransferLink: string;
};

export type N5CurriculumWeek = {
  week: number;
  theme: string;
  milestone: string;
  sessions: N5CurriculumSession[];
};

export type N5CurriculumMilestone = {
  code: string;
  title: string;
  acceptance: string;
  evidence: string;
};

export type N5PracticalCurriculum = {
  title: string;
  owner: string;
  examWindow: {
    label: string;
    status: "date_verification_required" | "verified";
    note: string;
  };
  classModel: {
    durationWeeks: string;
    classesPerWeek: number;
    minutesPerClass: number;
    rhythm: string[];
  };
  assessmentModel: N5AssessmentMilestone[];
  qualificationThresholdPercent: number;
  remediationCategories: N5RemediationCategory[];
  proofTaskTypes: N5ProofTaskType[];
  weeks: N5CurriculumWeek[];
  milestones: N5CurriculumMilestone[];
};

export const n5PracticalCurriculum =
  n5PracticalCurriculumData as N5PracticalCurriculum;

export const n5CurriculumWeeks = n5PracticalCurriculum.weeks;
export const n5CurriculumMilestones = n5PracticalCurriculum.milestones;
export const n5CurriculumAssessmentModel = n5PracticalCurriculum.assessmentModel;

export function getN5CurriculumWeek(week: number) {
  return n5CurriculumWeeks.find((item) => item.week === week) ?? null;
}

export function getN5CurriculumSession(week: number, classNo: 1 | 2 | 3) {
  return getN5CurriculumWeek(week)?.sessions.find(
    (session) => session.classNo === classNo
  ) ?? null;
}

export function getN5CurriculumCurrentFocus() {
  const week = n5CurriculumWeeks[0] ?? null;
  const session = week?.sessions[0] ?? null;

  if (!week || !session) {
    return null;
  }

  return {
    ...session,
    week: week.week,
    title: week.theme,
    classFocus: session.focus,
  };
}

export function getN5CurriculumTotals() {
  const weekCount = n5CurriculumWeeks.length;
  const classCount = n5CurriculumWeeks.reduce(
    (total, week) => total + week.sessions.length,
    0
  );
  const requiredMinutes =
    classCount * n5PracticalCurriculum.classModel.minutesPerClass;

  return {
    weekCount,
    classCount,
    requiredMinutes,
    requiredHours: Number((requiredMinutes / 60).toFixed(1)),
  };
}
