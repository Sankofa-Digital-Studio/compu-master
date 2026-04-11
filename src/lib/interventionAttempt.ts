export type LeakCode =
  | "RIBBON_NAV"
  | "THEORY_RECALL"
  | "FILE_MGMT"
  | "WORD_LAYOUT"
  | "MAIL_MERGE"
  | "EXCEL_REFERENCING"
  | "EXCEL_FUNCTIONS"
  | "SORT_FILTER"
  | "PRINT_OUTPUT"
  | "INSTRUCTION_CONTROL"
  | "TIME_DISCIPLINE";

export type RubricCategoryCode =
  | "ACCURACY"
  | "MANIPULATION"
  | "INSTRUCTION_CONTROL"
  | "TIME_CONTROL"
  | "VERIFICATION_DISCIPLINE";

export type AttemptRubricScore = {
  code: RubricCategoryCode;
  title: string;
  earned: number;
  available: number;
};

export type AttemptDeduction = {
  code: string;
  label: string;
  points: number;
  reason: string;
};

export type AttemptResultSummary = {
  percent: number;
  rawScore: number;
  deductionTotal: number;
  readinessBand: "critical" | "unstable" | "developing" | "exam_ready";
  rubricScores: AttemptRubricScore[];
  deductions: AttemptDeduction[];
  recommendedFocus: LeakCode[];
};

export type AttemptState = {
  assessmentId: string;
  studentCode: string;
  startedAt: number;
  endTime: number;
  answers: Record<string, number>;
  submittedAt?: number;
  score?: number;
  total?: number;
  leakCounts?: Partial<Record<LeakCode, number>>;
  result?: AttemptResultSummary;
  updatedAt: number;
};

export function normalizeStudentCode(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "-");
}
