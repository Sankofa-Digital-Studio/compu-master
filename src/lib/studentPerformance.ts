import type { LeakCode, SubjectCode } from "@/lib/interventionAttempt";

export type AcademicSubjectCode = Extract<SubjectCode, "n5" | "n6">;
export type StudentTaskCode =
  | "assignment_1"
  | "test_1"
  | "internal_exam"
  | "external_exam";

export type StudentAcademicTaskConfig = {
  code: StudentTaskCode;
  title: string;
  shortTitle: string;
  rawTotal: number;
  weightPercent: number;
  category: "coursework" | "external";
};

export type StudentAcademicProfile = {
  subjectCode: AcademicSubjectCode;
  studentCode: string;
  rawMarks: Partial<Record<Exclude<StudentTaskCode, "external_exam">, number | null>>;
  desiredFinalMark?: number | null;
  externalExamMark?: number | null;
  updatedAt: number;
};

export type StudentAcademicTaskView = StudentAcademicTaskConfig & {
  rawMark: number | null;
  convertedMark: number;
  status: "completed" | "pending";
};

export type WeaknessArea = {
  code: string;
  title: string;
  detail: string;
};

export type RiskTag = "critical" | "at_risk" | "watch";

export type MixedPaperItem = {
  id: string;
  subjectCode: AcademicSubjectCode;
  sourceLabel: string;
  section: string;
  marks: number;
  prompt: string;
  reason: string;
  leakCodes: LeakCode[];
};

const n5TaskConfig: StudentAcademicTaskConfig[] = [
  {
    code: "assignment_1",
    title: "Task 1 Assignment",
    shortTitle: "Assignment",
    rawTotal: 100,
    weightPercent: 20,
    category: "coursework",
  },
  {
    code: "test_1",
    title: "Task 2 Test 1",
    shortTitle: "Test 1",
    rawTotal: 50,
    weightPercent: 30,
    category: "coursework",
  },
  {
    code: "internal_exam",
    title: "Task 3 Internal Exam",
    shortTitle: "Internal Exam",
    rawTotal: 100,
    weightPercent: 50,
    category: "coursework",
  },
];

const n6TaskConfig: StudentAcademicTaskConfig[] = [
  {
    code: "assignment_1",
    title: "Task 1 Assignment",
    shortTitle: "Assignment",
    rawTotal: 100,
    weightPercent: 20,
    category: "coursework",
  },
  {
    code: "test_1",
    title: "Task 2 Test 1",
    shortTitle: "Test 1",
    rawTotal: 100,
    weightPercent: 30,
    category: "coursework",
  },
  {
    code: "internal_exam",
    title: "Task 3 Internal Exam",
    shortTitle: "Internal Exam",
    rawTotal: 70,
    weightPercent: 50,
    category: "coursework",
  },
  {
    code: "external_exam",
    title: "External DHET Exam",
    shortTitle: "External Exam",
    rawTotal: 100,
    weightPercent: 60,
    category: "external",
  },
];

function getTaskConfig(subjectCode: AcademicSubjectCode) {
  return subjectCode === "n6" ? n6TaskConfig : n5TaskConfig;
}

const mixedPaperBank: MixedPaperItem[] = [
  {
    id: "n5-excel-pressure",
    subjectCode: "n5",
    sourceLabel: "Prior-paper blend A",
    section: "Spreadsheet Control",
    marks: 25,
    prompt:
      "Complete a spreadsheet section with IF logic, absolute references, sorting, filtering, and print settings under time pressure.",
    reason:
      "This exposes whether the student loses marks through formula setup, rushed checking, or output control.",
    leakCodes: ["EXCEL_FUNCTIONS", "EXCEL_REFERENCING", "SORT_FILTER", "TIME_DISCIPLINE"],
  },
  {
    id: "n5-word-output",
    subjectCode: "n5",
    sourceLabel: "Prior-paper blend B",
    section: "Word Production",
    marks: 25,
    prompt:
      "Rebuild a formatted business document, then execute a mail merge and final print-output checks.",
    reason:
      "This reveals layout leaks, merge-sequence errors, and whether the student verifies the final output before submission.",
    leakCodes: ["WORD_LAYOUT", "MAIL_MERGE", "PRINT_OUTPUT", "INSTRUCTION_CONTROL"],
  },
  {
    id: "n5-theory-interpretation",
    subjectCode: "n5",
    sourceLabel: "Prior-paper blend C",
    section: "Theory Interpretation",
    marks: 20,
    prompt:
      "Answer a timed theory set with short explanations on hardware, file management, and office workflow control.",
    reason:
      "This checks whether marks leak through weak interpretation and thin theory recall rather than practical skill alone.",
    leakCodes: ["THEORY_RECALL", "FILE_MGMT", "INSTRUCTION_CONTROL"],
  },
  {
    id: "n5-speed-check",
    subjectCode: "n5",
    sourceLabel: "Prior-paper blend D",
    section: "Timed Verification",
    marks: 30,
    prompt:
      "Complete a mixed mini-paper in one sitting and submit a marked checklist of every verification step completed.",
    reason:
      "This shows if the mark goal is realistic once timing discipline and quality checks are forced into the same attempt.",
    leakCodes: ["TIME_DISCIPLINE", "PRINT_OUTPUT", "INSTRUCTION_CONTROL"],
  },
  {
    id: "n6-cloud-comms",
    subjectCode: "n6",
    sourceLabel: "Prior-paper blend A",
    section: "Notebook and Cloud Workflow",
    marks: 25,
    prompt:
      "Execute a task that requires note capture, cloud sharing, permissions correction, and communication-method selection.",
    reason:
      "This tests whether the student can keep the workflow stable before content quality is even assessed.",
    leakCodes: ["NOTEBOOK_WORKFLOW", "CLOUD_COLLAB", "COMMUNICATION_THEORY"],
  },
  {
    id: "n6-integration-pressure",
    subjectCode: "n6",
    sourceLabel: "Prior-paper blend B",
    section: "Integrated Practical",
    marks: 30,
    prompt:
      "Complete an integrated scenario that moves evidence across applications while meeting naming and screenshot requirements.",
    reason:
      "This surfaces integration leaks, evidence problems, and rushed exam behaviour.",
    leakCodes: ["INTEGRATION_CONTROL", "SCREENSHOT_EVIDENCE", "TIME_DISCIPLINE"],
  },
  {
    id: "n6-database-logic",
    subjectCode: "n6",
    sourceLabel: "Prior-paper blend C",
    section: "Database and Query Logic",
    marks: 20,
    prompt:
      "Solve a database scenario with criteria, calculated fields, and a short explanation of why the query returns the required output.",
    reason:
      "This separates genuine logic understanding from menu-click memory.",
    leakCodes: ["DATABASE_LOGIC", "THEORY_EXPLANATION", "INSTRUCTION_CONTROL"],
  },
  {
    id: "n6-theory-writing",
    subjectCode: "n6",
    sourceLabel: "Prior-paper blend D",
    section: "Theory Writing",
    marks: 25,
    prompt:
      "Answer a short written paper on communication technologies, collaboration tools, and workflow controls in full sentences.",
    reason:
      "This exposes whether the student loses marks through explanation quality and interpretation of the question.",
    leakCodes: ["COMMUNICATION_THEORY", "THEORY_EXPLANATION", "INSTRUCTION_CONTROL"],
  },
];

function clampMark(value: number | null | undefined, max: number) {
  if (value === null || typeof value === "undefined" || Number.isNaN(value)) {
    return null;
  }

  return Math.max(0, Math.min(max, value));
}

export function supportsAcademicProfile(subjectCode: SubjectCode): subjectCode is AcademicSubjectCode {
  return subjectCode === "n5" || subjectCode === "n6";
}

export function createDefaultAcademicProfile(
  subjectCode: AcademicSubjectCode,
  studentCode: string
): StudentAcademicProfile {
  const normalizedCode = studentCode.trim().toUpperCase();
  const seededN5Profiles: Record<
    string,
    {
      assignment_1: number;
      test_1: number;
      internal_exam: number;
    }
  > = {
    "N5-N5001": { assignment_1: 78, test_1: 22, internal_exam: 21 },
    "N5-N5002": { assignment_1: 85, test_1: 13, internal_exam: 40 },
    "N5-N5003": { assignment_1: 81, test_1: 24, internal_exam: 44 },
    "N5-N5004": { assignment_1: 85, test_1: 41, internal_exam: 37 },
  };
  const seededProfile =
    subjectCode === "n5" ? seededN5Profiles[normalizedCode] : undefined;

  return {
    subjectCode,
    studentCode,
    rawMarks: {
      assignment_1: seededProfile?.assignment_1 ?? null,
      test_1: seededProfile?.test_1 ?? null,
      internal_exam: seededProfile?.internal_exam ?? null,
    },
    desiredFinalMark: null,
    externalExamMark: null,
    updatedAt: Date.now(),
  };
}

export function normalizeAcademicProfile(
  profile: StudentAcademicProfile
): StudentAcademicProfile {
  const subjectCode = profile.subjectCode === "n6" ? "n6" : "n5";
  const taskConfig = getTaskConfig(subjectCode);
  const assignmentTask = taskConfig.find((task) => task.code === "assignment_1");
  const test1Task = taskConfig.find((task) => task.code === "test_1");
  const internalTask = taskConfig.find((task) => task.code === "internal_exam");

  return {
    ...profile,
    subjectCode,
    rawMarks: {
      assignment_1: clampMark(
        profile.rawMarks.assignment_1,
        assignmentTask?.rawTotal ?? 100
      ),
      test_1: clampMark(profile.rawMarks.test_1, test1Task?.rawTotal ?? 50),
      internal_exam: clampMark(
        profile.rawMarks.internal_exam,
        internalTask?.rawTotal ?? 100
      ),
    },
    desiredFinalMark: clampMark(profile.desiredFinalMark, 100),
    externalExamMark: clampMark(profile.externalExamMark, 100),
  };
}

export function getRiskTag(
  profile: StudentAcademicProfile,
  leakCounts?: Partial<Record<LeakCode, number>>
): RiskTag {
  const coursework = getCourseworkSummary(profile);
  const topLeakCount = Object.values(leakCounts ?? {}).reduce(
    (sum, value) => sum + (value ?? 0),
    0
  );

  if (coursework.securedWeight < 45 || topLeakCount >= 6) {
    return "critical";
  }

  if (coursework.securedWeight < 60 || topLeakCount >= 3) {
    return "at_risk";
  }

  return "watch";
}

export function buildFocusedLearningPath(
  profile: StudentAcademicProfile,
  riskTag: RiskTag
) {
  if (profile.subjectCode === "n5") {
    if (riskTag === "critical") {
      return [
        "Deep-end practical first: unfamiliar tasks before any guided notes.",
        "Minimum 12-minute independent solve before lecturer help.",
        "Word layout + formatting drills under timed correction cycles.",
        "OneNote rebuild from memory after each correction session.",
        "File-management evidence discipline (PrintScreen, naming, folder control).",
      ];
    }

    if (riskTag === "at_risk") {
      return [
        "Alternate familiar and unfamiliar tasks to enforce transfer.",
        "Theory D-I-A loop: Define, Interpret, Apply per question.",
        "Focused OneNote structure checks at end of each session.",
        "Weekly timed mini-paper with strict instruction compliance marking.",
      ];
    }

    return [
      "Maintain deep-end exposure twice weekly.",
      "Increase theory explanation depth and command-word precision.",
      "Cross-link OneNote summaries to practical outputs.",
    ];
  }

  if (riskTag === "critical") {
    return [
      "Deep-end N6 scenarios with unfamiliar Excel variants first.",
      "Mandatory Word production + OneNote workflow correction loops.",
      "No immediate hints: require method justification before support.",
      "Theory interpretation drills with short structured responses.",
    ];
  }

  if (riskTag === "at_risk") {
    return [
      "Retain Excel strength while injecting unfamiliar functions and context shifts.",
      "Raise Word layout precision and OneNote retrieval quality.",
      "Interpretation-first theory routine before practical attempts.",
    ];
  }

  return [
    "Sustain advanced Excel with unfamiliar data structures.",
    "Keep weekly integrated Word+OneNote practical evidence checks.",
    "Run timed theory interpretation blocks to prevent drift.",
  ];
}

export function getAcademicTaskViews(profile: StudentAcademicProfile) {
  return getTaskConfig(profile.subjectCode).map<StudentAcademicTaskView>((task) => {
    const rawMark =
      task.code === "external_exam"
        ? clampMark(profile.externalExamMark, task.rawTotal)
        : clampMark(profile.rawMarks[task.code], task.rawTotal);
    const convertedMark =
      rawMark === null ? 0 : Number(((rawMark / task.rawTotal) * task.weightPercent).toFixed(1));

    return {
      ...task,
      rawMark,
      convertedMark,
      status: rawMark === null ? "pending" : "completed",
    };
  });
}

export function getCourseworkSummary(profile: StudentAcademicProfile) {
  const tasks = getAcademicTaskViews(profile).filter(
    (task) => task.category === "coursework"
  );
  const securedWeight = Number(
    tasks.reduce((sum, task) => sum + task.convertedMark, 0).toFixed(1)
  );
  const completedWeight = tasks
    .filter((task) => task.status === "completed")
    .reduce((sum, task) => sum + task.weightPercent, 0);
  const qualifiesForExternal = securedWeight >= 40;
  const internalExamTask = tasks.find((task) => task.code === "internal_exam");
  const marksNeededForQualification =
    internalExamTask && internalExamTask.status === "pending"
      ? Math.max(0, Number((((40 - securedWeight) / internalExamTask.weightPercent) * 100).toFixed(1)))
      : 0;

  return {
    tasks,
    securedWeight,
    completedWeight,
    qualifiesForExternal,
    marksNeededForQualification,
  };
}

export function getTargetSummary(profile: StudentAcademicProfile) {
  const coursework = getCourseworkSummary(profile);
  const desiredFinalMark = clampMark(profile.desiredFinalMark, 100);
  const externalExamMark = clampMark(profile.externalExamMark, 100);
  const assumedCurrentFinalMark =
    externalExamMark === null
      ? null
      : Number((coursework.securedWeight * 0.4 + externalExamMark * 0.6).toFixed(1));
  const requiredExternalExamMark =
    desiredFinalMark === null
      ? null
      : Number((((desiredFinalMark - coursework.securedWeight * 0.4) / 0.6)).toFixed(1));

  return {
    desiredFinalMark,
    externalExamMark,
    assumedCurrentFinalMark,
    requiredExternalExamMark:
      requiredExternalExamMark === null
        ? null
        : Math.max(0, Math.min(100, requiredExternalExamMark)),
    targetGap:
      desiredFinalMark === null ? null : Number((desiredFinalMark - coursework.securedWeight).toFixed(1)),
  };
}

export function getWeaknessAreas(
  leakCounts: Partial<Record<LeakCode, number>> | undefined,
  profile: StudentAcademicProfile
) {
  const coursework = getCourseworkSummary(profile);
  const target = getTargetSummary(profile);
  const leakEntries = Object.entries(leakCounts ?? {}).sort((a, b) => b[1] - a[1]);
  const weaknessAreas: WeaknessArea[] = [];

  const hasTimeLeak = leakEntries.some(([code]) => code === "TIME_DISCIPLINE");
  const hasInterpretationLeak = leakEntries.some(([code]) =>
    ["INSTRUCTION_CONTROL", "THEORY_EXPLANATION", "COMMUNICATION_THEORY"].includes(code)
  );
  const hasKnowledgeLeak = leakEntries.some(([code]) =>
    [
      "EXCEL_FUNCTIONS",
      "EXCEL_REFERENCING",
      "DATABASE_LOGIC",
      "HTML_SYNTAX",
      "MAIL_MERGE",
      "THEORY_RECALL",
    ].includes(code)
  );

  if (coursework.securedWeight < 40) {
    weaknessAreas.push({
      code: "qualification-risk",
      title: "Qualification risk",
      detail:
        coursework.marksNeededForQualification > 100
          ? "Even a perfect internal exam will not reach the 40% entry threshold. Previous task marks need review."
          : `The current coursework stands at ${coursework.securedWeight}%. The immediate priority is reaching the 40% exam-entry threshold.`,
    });
  }

  if (hasTimeLeak) {
    weaknessAreas.push({
      code: "time",
      title: "Time discipline",
      detail:
        "Marks are leaking through slow task execution, weak checking discipline, or panic near the end of the paper.",
    });
  }

  if (hasInterpretationLeak) {
    weaknessAreas.push({
      code: "interpretation",
      title: "Interpretation of questions",
      detail:
        "The student is dropping marks by misreading instructions, under-explaining theory answers, or missing command words in the task.",
    });
  }

  if (hasKnowledgeLeak) {
    weaknessAreas.push({
      code: "knowledge",
      title: "Knowledge gap",
      detail:
        "There are content weaknesses in the core subject tools or theory, so revision has to be targeted rather than generic repetition.",
    });
  }

  if (target.requiredExternalExamMark !== null && target.requiredExternalExamMark > 75) {
    weaknessAreas.push({
      code: "target-pressure",
      title: "Target pressure",
      detail:
        `The current target requires about ${target.requiredExternalExamMark}% in the external paper on a 40/60 internal-to-external split. That is possible only if the leak pattern is reduced fast.`,
    });
  }

  return weaknessAreas.length
    ? weaknessAreas
    : [
        {
          code: "baseline",
          title: "Baseline still forming",
          detail:
            "There is not enough completed assessment data yet to isolate a dominant leak area. Complete the gate and update the task marks first.",
        },
      ];
}

export function curateMixedPaper(
  subjectCode: AcademicSubjectCode,
  leakCounts: Partial<Record<LeakCode, number>> | undefined,
  desiredFinalMark: number | null | undefined
) {
  const topLeakCodes = new Set(
    Object.entries(leakCounts ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([code]) => code as LeakCode)
  );

  return mixedPaperBank
    .filter((item) => item.subjectCode === subjectCode)
    .map((item) => ({
      ...item,
      rank:
        item.leakCodes.reduce(
          (score, leakCode) => score + (topLeakCodes.has(leakCode) ? 3 : 0),
          0
        ) + ((desiredFinalMark ?? 0) >= 65 ? 1 : 0),
    }))
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 4)
    .map((item) => ({
      id: item.id,
      subjectCode: item.subjectCode,
      sourceLabel: item.sourceLabel,
      section: item.section,
      marks: item.marks,
      prompt: item.prompt,
      reason: item.reason,
      leakCodes: item.leakCodes,
    }));
}
