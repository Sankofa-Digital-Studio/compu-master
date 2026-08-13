export type PlatformSubjectCode =
  | "computer-practice"
  | "financial-accounting-n4"
  | "ebm-n6"
  | "nsc-mathematics-grade-12";

export type PlatformEnvironmentMode = "live-app" | "subject-pack";

export type PlatformSubjectEnvironment = {
  code: PlatformSubjectCode;
  title: string;
  mode: PlatformEnvironmentMode;
  routePrefix: string;
  dataScope: string;
  examBoard: "Nated" | "NSC" | "CAPS" | "IEB-branch" | "Internal";
  contentBoundary: string;
  markingBoundary: string;
  progression: readonly ["ELIM 15", "ELIM 18", "Level 4", "Level 5"];
  defaultLeaks: readonly string[];
  allowIeb: boolean;
};

const baseProgression = ["ELIM 15", "ELIM 18", "Level 4", "Level 5"] as const;

export const platformCoreCapabilities = [
  "student access/session boundary",
  "lecturer/admin release controls",
  "gate-based progression engine",
  "source manifest and audit trail",
  "CBT-framed recovery routing",
  "examiner-thinking and mark-worthy answer module",
  "automated marking and leak identifiers",
  "Vercel deployment workflow",
  "Supabase-ready persistence with local fallback",
] as const;

export const platformSubjectEnvironments: readonly PlatformSubjectEnvironment[] = [
  {
    code: "computer-practice",
    title: "Computer Practice N5/N6 and CAT",
    mode: "live-app",
    routePrefix: "/",
    dataScope: "computer-practice",
    examBoard: "Nated",
    contentBoundary:
      "Existing live app streams stay in src/app, src/lib, public/nated5, public/nated6, and public/cat.",
    markingBoundary:
      "Computer-specific practical evidence, application output, instruction control, and leak codes remain isolated here.",
    progression: baseProgression,
    defaultLeaks: [
      "WORD_LAYOUT",
      "EXCEL_FUNCTIONS",
      "INSTRUCTION_CONTROL",
      "TIME_DISCIPLINE",
      "SCREENSHOT_EVIDENCE",
    ],
    allowIeb: false,
  },
  {
    code: "financial-accounting-n4",
    title: "Financial Accounting N4",
    mode: "subject-pack",
    routePrefix: "/accounting-n4",
    dataScope: "financial-accounting-n4",
    examBoard: "Nated",
    contentBoundary:
      "Accounting content must use its own subject pack, ledger examples, source manifest, and marking script.",
    markingBoundary:
      "Accounting leaks focus on layout, working notes, ledger process, calculations, and format marks.",
    progression: baseProgression,
    defaultLeaks: [
      "LAYOUT_DISCIPLINE",
      "WORKING_NOTE_GAP",
      "LEDGER_PROCESS",
      "CALCULATION_ACCURACY",
      "FORMAT_MARK_LOSS",
    ],
    allowIeb: false,
  },
  {
    code: "ebm-n6",
    title: "Entrepreneurship and Business Management N6",
    mode: "subject-pack",
    routePrefix: "/ebm-n6",
    dataScope: "ebm-n6",
    examBoard: "Nated",
    contentBoundary:
      "EBM content must use its own case-study pack, business language, source manifest, and marking script.",
    markingBoundary:
      "EBM leaks focus on command words, justification, business consequences, unsupported claims, and case-study reading.",
    progression: baseProgression,
    defaultLeaks: [
      "COMMAND_WORD_MISMATCH",
      "THIN_JUSTIFICATION",
      "NO_BUSINESS_CONSEQUENCE",
      "UNSUPPORTED_CLAIM",
      "CASE_STUDY_MISREAD",
    ],
    allowIeb: false,
  },
  {
    code: "nsc-mathematics-grade-12",
    title: "NSC Mathematics Grade 12",
    mode: "subject-pack",
    routePrefix: "/maths-grade-12",
    dataScope: "nsc-mathematics-grade-12",
    examBoard: "IEB-branch",
    contentBoundary:
      "Mathematics content must keep CAPS/NSC core separate from IEB-specific wording and examiner patterns.",
    markingBoundary:
      "Mathematics leaks focus on method marks, algebraic reasoning, diagrams, calculator dependence, and exam-board wording.",
    progression: baseProgression,
    defaultLeaks: [
      "METHOD_MARK_LOSS",
      "ALGEBRAIC_REASONING",
      "DIAGRAM_INTERPRETATION",
      "CALCULATOR_DEPENDENCE",
      "IEB_WORDING_MISMATCH",
    ],
    allowIeb: true,
  },
];

export function getPlatformSubjectEnvironment(code: PlatformSubjectCode) {
  return platformSubjectEnvironments.find((subject) => subject.code === code);
}

export function getSubjectDataScopes() {
  return platformSubjectEnvironments.map((subject) => subject.dataScope);
}
