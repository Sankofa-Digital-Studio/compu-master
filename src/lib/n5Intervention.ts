import type {
  AttemptDeduction,
  AttemptResultSummary,
  AttemptRubricScore,
  AttemptState,
  LeakCode,
  RubricCategoryCode,
} from "@/lib/interventionAttempt";

export type InterventionQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  leak: LeakCode;
  rationale: string;
  rubricCategory: RubricCategoryCode;
  marks: number;
};

export type AssessmentStatus = "available" | "locked" | "completed";
export type AssessmentMode = "practical" | "theory" | "hybrid";
export type AssessmentMasteryRole =
  | "foundation"
  | "application_gate"
  | "application_capstone"
  | "mastery_exam";

export type InterventionAssessment = {
  id: string;
  code: string;
  title: string;
  description: string;
  durationMinutes: number;
  readingWindowMinutes: number;
  target: string;
  rubricFocus: string[];
  status: AssessmentStatus;
  totalMarks?: number;
  questions?: InterventionQuestion[];
  mode?: AssessmentMode;
  applicationLabel?: string;
  examScopeLabel?: string;
  examLens?: string;
  descriptors?: string[];
  progressionSteps?: string[];
  studyGuideReference?: string[];
  masteryRole?: AssessmentMasteryRole;
  requiresCompletionOf?: string[];
};

type RubricDescriptor = {
  code: RubricCategoryCode;
  title: string;
  detail: string;
};

const rubricDescriptors: RubricDescriptor[] = [
  {
    code: "ACCURACY",
    title: "Accuracy",
    detail: "Correct answer, correct tool, correct command, correct output.",
  },
  {
    code: "MANIPULATION",
    title: "Manipulation",
    detail: "Student uses the required method instead of guessing or manual shortcuts.",
  },
  {
    code: "INSTRUCTION_CONTROL",
    title: "Instruction Control",
    detail: "Verbs, constraints, and deliverables are followed exactly.",
  },
  {
    code: "TIME_CONTROL",
    title: "Time Control",
    detail: "Work is completed inside the fixed window without panic rework.",
  },
  {
    code: "VERIFICATION_DISCIPLINE",
    title: "Verification Discipline",
    detail: "Student checks references, ranges, rounding, and output before locking.",
  },
];

const criticalLeakDeductions: Partial<Record<LeakCode, AttemptDeduction>> = {
  FILE_MGMT: {
    code: "FILE_CONTROL_FAILURE",
    label: "File control failure",
    points: 5,
    reason: "Wrong save, rename, or folder action can destroy marks across the whole practical section.",
  },
  EXCEL_REFERENCING: {
    code: "ABSOLUTE_REFERENCE_BREAK",
    label: "Absolute reference failure",
    points: 5,
    reason: "A core referencing error will cascade through copied formulas in the practical paper.",
  },
  EXCEL_FUNCTIONS: {
    code: "FUNCTION_COMMAND_FAILURE",
    label: "Required function not recognised",
    points: 5,
    reason: "Students lose direct marks when they cannot identify the function the paper explicitly asks for.",
  },
  PRINT_OUTPUT: {
    code: "PRINT_CONTROL_FAILURE",
    label: "Print/output control failure",
    points: 5,
    reason: "Wrong print setup wastes easy marks even when the content is otherwise correct.",
  },
  INSTRUCTION_CONTROL: {
    code: "INSTRUCTION_FAILURE",
    label: "Instruction control failure",
    points: 5,
    reason: "Misreading verbs and constraints causes avoidable mark loss across the full paper.",
  },
  TIME_DISCIPLINE: {
    code: "DISCIPLINE_FAILURE",
    label: "Discipline workflow failure",
    points: 5,
    reason: "Weak sequencing under pressure leads to rushed errors later in the paper.",
  },
};

export const interventionRubric = rubricDescriptors;

export const leakGuidance: Partial<Record<LeakCode, { title: string; action: string }>> = {
  RIBBON_NAV: {
    title: "Ribbon navigation",
    action: "Re-teach command location before practical work. Student must know where to begin before touching the task.",
  },
  THEORY_RECALL: {
    title: "Theory recall",
    action: "Run short retrieval drills until the student can recall definitions and cycles without prompts.",
  },
  FILE_MGMT: {
    title: "File management",
    action: "Force rename, move, copy, save-as, and folder drills with exact instruction checking.",
  },
  WORD_LAYOUT: {
    title: "Word layout",
    action: "Assign page setup, numbering, table, and margin correction drills under time pressure.",
  },
  MAIL_MERGE: {
    title: "Mail merge",
    action: "Rebuild the full merge path: data source, field insert, preview, finish, output.",
  },
  EXCEL_REFERENCING: {
    title: "Excel referencing",
    action: "Stop progression until absolute vs relative references are stable during copy-down drills.",
  },
  EXCEL_FUNCTIONS: {
    title: "Excel functions",
    action: "Target SUM, AVERAGE, COUNTIF, IF, and formula-reading drills before the next gate.",
  },
  SORT_FILTER: {
    title: "Sort and filter",
    action: "Run command-location and execution drills so students stop losing marks on Data tab actions.",
  },
  PRINT_OUTPUT: {
    title: "Print and output",
    action: "Force orientation, scaling, margins, print area, and page-fit drills before another timed paper.",
  },
  INSTRUCTION_CONTROL: {
    title: "Instruction control",
    action: "Train verb decoding: calculate, use a function, display as, insert, copy, print, rename, save as.",
  },
  TIME_DISCIPLINE: {
    title: "Time discipline",
    action: "Enforce read, plan, execute, verify. Student should not move to the next gate without this routine.",
  },
};

export const n5Assessments: InterventionAssessment[] = [
  {
    id: "gate-01",
    code: "Gate 01",
    title: "Ribbon Control Theory Test",
    description:
      "Compulsory first gate. Students must prove they know where commands live before touching practical remediation.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target:
      "Stop ribbon confusion, print confusion, and basic command uncertainty before the internal exam.",
    rubricFocus: ["Accuracy", "Instruction Control", "Time Control"],
    status: "available",
    totalMarks: 100,
    questions: [
      {
        id: "q1",
        prompt:
          "In Microsoft Word, which tab is used first when a user wants to change page orientation from portrait to landscape?",
        options: ["Insert", "Layout", "Review", "View"],
        correctIndex: 1,
        leak: "RIBBON_NAV",
        rationale: "Orientation lives under Layout because it controls page setup.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "q2",
        prompt:
          "A student wants to send the same letter to many recipients using names from a list. Which Word tab should they open first?",
        options: ["References", "Mailings", "Home", "Design"],
        correctIndex: 1,
        leak: "MAIL_MERGE",
        rationale: "Mail merge tools sit on the Mailings tab.",
        rubricCategory: "MANIPULATION",
        marks: 8,
      },
      {
        id: "q3",
        prompt:
          "In Excel, where does a user go to apply Sort A to Z to a selected table?",
        options: ["Data tab", "Formulas tab", "Review tab", "Page Layout tab"],
        correctIndex: 0,
        leak: "SORT_FILTER",
        rationale: "Sorting and filtering are controlled from Data.",
        rubricCategory: "MANIPULATION",
        marks: 8,
      },
      {
        id: "q4",
        prompt:
          "A worksheet must print on one page wide. Which area should the user use first in Excel?",
        options: ["Home > Styles", "Data > Forecast", "Page Layout > Scale to Fit", "Review > Protect Sheet"],
        correctIndex: 2,
        leak: "PRINT_OUTPUT",
        rationale: "Scale to Fit controls width and page fitting.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 8,
      },
      {
        id: "q5",
        prompt:
          "If a formula must keep the tax rate cell fixed when copied down, what should be used?",
        options: ["Merged cells", "Absolute reference", "Conditional formatting", "Filter"],
        correctIndex: 1,
        leak: "EXCEL_REFERENCING",
        rationale: "Absolute referencing locks the source cell during copying.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "q6",
        prompt:
          "Which command should be used if the paper says 'use a function to count cells that meet a condition'?",
        options: ["COUNTIF", "COUNTA", "COUNTBLANK", "SUM"],
        correctIndex: 0,
        leak: "EXCEL_FUNCTIONS",
        rationale: "COUNTIF counts cells matching a specific rule.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "q7",
        prompt:
          "A student wants to insert page numbers at the bottom of a Word document. Where do they start?",
        options: ["Insert tab", "Home tab", "Draw tab", "Review tab"],
        correctIndex: 0,
        leak: "WORD_LAYOUT",
        rationale: "Headers, footers, and page numbering are inserted from Insert.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "q8",
        prompt:
          "If the exam requires margins to be set to 2.54 cm, which tab is the correct place to begin in Word?",
        options: ["Layout", "References", "Mailings", "View"],
        correctIndex: 0,
        leak: "WORD_LAYOUT",
        rationale: "Margins are page layout controls.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 8,
      },
      {
        id: "q9",
        prompt:
          "Which sequence best matches the information processing cycle tested in N5?",
        options: [
          "Input, processing, storage, output",
          "Input, processing, output, storage",
          "Storage, processing, output, input",
          "Processing, output, input, storage",
        ],
        correctIndex: 1,
        leak: "THEORY_RECALL",
        rationale: "The standard sequence is input, processing, output, then storage.",
        rubricCategory: "ACCURACY",
        marks: 6,
      },
      {
        id: "q10",
        prompt:
          "A student must create, move, copy, and rename files and folders. Which area of the syllabus does that fall under first?",
        options: ["File management", "Mail merge", "Blogging", "Database relationships"],
        correctIndex: 0,
        leak: "FILE_MGMT",
        rationale: "Those actions are core file management tasks.",
        rubricCategory: "ACCURACY",
        marks: 6,
      },
      {
        id: "q11",
        prompt: "The paper says '2 decimals'. Which statement is correct?",
        options: [
          "Formatting alone always changes the stored value",
          "ROUND changes the value; formatting changes appearance",
          "Decimal places only matter in Word tables",
          "Sorting automatically rounds values",
        ],
        correctIndex: 1,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Students lose marks when they confuse formatting with actual rounding.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 10,
      },
      {
        id: "q12",
        prompt:
          "The intervention model requires students to work in which order?",
        options: [
          "Guess, type, print, fix later",
          "Read, plan, execute, verify",
          "Open, skip, retry, repeat",
          "Type, decorate, save, exit",
        ],
        correctIndex: 1,
        leak: "TIME_DISCIPLINE",
        rationale: "The enforced workflow is read, plan, execute, verify.",
        rubricCategory: "TIME_CONTROL",
        marks: 10,
      },
    ],
  },
  {
    id: "gate-02",
    code: "Gate 02",
    title: "File and Print Control Drill",
    description:
      "Teacher-released file-management and print discipline gate built from repeated past-paper losses.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Remove avoidable losses from save, rename, file path control, and print setup.",
    rubricFocus: ["Accuracy", "Manipulation", "Instruction Control", "Verification Discipline"],
    status: "locked",
    totalMarks: 100,
    questions: [
      {
        id: "g2q1",
        prompt:
          "The paper says 'Save the document in your examination folder as REPORT_1'. Which action best follows that instruction?",
        options: [
          "Use Save As and type REPORT_1 in the required folder",
          "Print the document first and rename the hard copy",
          "Close the file and hope autosave keeps the right name",
          "Create a shortcut on the desktop",
        ],
        correctIndex: 0,
        leak: "FILE_MGMT",
        rationale: "Save As is the controlled method for creating the required file name in the correct folder.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "g2q2",
        prompt:
          "A file must be renamed without changing its file type. What must stay untouched?",
        options: ["The extension", "The font", "The folder icon", "The recycle bin"],
        correctIndex: 0,
        leak: "FILE_MGMT",
        rationale: "Changing the extension can make the file unusable or incorrect for marking.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "g2q3",
        prompt:
          "If the exam says 'move the file', what should happen after the action is completed correctly?",
        options: [
          "The file exists in the new folder only",
          "The file exists in both folders",
          "The file is printed automatically",
          "The file becomes read-only",
        ],
        correctIndex: 0,
        leak: "FILE_MGMT",
        rationale: "Move transfers the file to the new location instead of copying it.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "g2q4",
        prompt:
          "The instruction says 'copy the image file into the Evidence folder'. Which result is correct?",
        options: [
          "The file remains in the original folder and also appears in Evidence",
          "The original file disappears completely",
          "The file opens in Word automatically",
          "The copied file must change extension",
        ],
        correctIndex: 0,
        leak: "FILE_MGMT",
        rationale: "Copy creates an additional instance while preserving the original.",
        rubricCategory: "MANIPULATION",
        marks: 8,
      },
      {
        id: "g2q5",
        prompt:
          "A worksheet must print landscape. Where should the user begin?",
        options: ["Page Layout > Orientation", "Data > Sort", "Home > Styles", "Review > Comments"],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale: "Orientation is a page layout setting.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "g2q6",
        prompt:
          "The paper says 'fit the worksheet to one page wide'. Which setting is most appropriate?",
        options: ["Scale to Fit width", "Bold headings", "Insert chart", "Freeze panes"],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale: "Scale to Fit controls how the printed sheet fits across pages.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "g2q7",
        prompt:
          "Before printing, what is the best way to confirm the correct pages, margins, and orientation?",
        options: ["Use Print Preview", "Insert a table", "Open a new workbook", "Rename the file"],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale: "Print Preview exposes layout problems before marks are lost on output.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "g2q8",
        prompt:
          "The paper says 'print gridlines'. What kind of instruction is this?",
        options: ["Output instruction", "Calculation instruction", "Mail merge instruction", "Theory definition"],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Printing gridlines affects output, not calculation.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 8,
      },
      {
        id: "g2q9",
        prompt:
          "If the exam file must be stored in a folder called FINAL_ANSWERS, what is the strongest discipline step before closing?",
        options: [
          "Verify the path and file name in the title bar or recent save dialog",
          "Change the wallpaper",
          "Open another application",
          "Delete the original instructions",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Students lose marks by saving in the wrong folder even when the work is correct.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 8,
      },
      {
        id: "g2q10",
        prompt:
          "The task says 'export the report as PDF'. Which response is correct?",
        options: [
          "Use an export/save-as option that creates a PDF output",
          "Rename the .docx extension to .pdf manually",
          "Print the document and scan it",
          "Take a screenshot of each page",
        ],
        correctIndex: 0,
        leak: "FILE_MGMT",
        rationale: "Manual renaming does not create a valid PDF file.",
        rubricCategory: "MANIPULATION",
        marks: 8,
      },
      {
        id: "g2q11",
        prompt:
          "What is the most accurate meaning of 'no negotiation' in this intervention system?",
        options: [
          "Students complete only the released gate and follow the method exactly",
          "Students may choose any easier activity first",
          "Students can restart the timer when ready",
          "Students may skip file instructions if the answer looks right",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "The system enforces single-gate completion with fixed process discipline.",
        rubricCategory: "TIME_CONTROL",
        marks: 6,
      },
      {
        id: "g2q12",
        prompt:
          "Which final sequence best protects marks in a file-and-print task?",
        options: [
          "Save, verify file name and path, preview, then print/export",
          "Print first, then try to rename later",
          "Copy random files, then hope the right one is there",
          "Skip preview because it wastes time",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Marks are protected by controlled sequencing, not rushed output.",
        rubricCategory: "TIME_CONTROL",
        marks: 6,
      },
    ],
  },
  {
    id: "gate-03",
    code: "Gate 03",
    title: "Word Structure Drill",
    description:
      "Timed Word correction block focused on layout, styles, headers, pictures, and output quality.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Expose layout sloppiness before the internal exam.",
    rubricFocus: ["Accuracy", "Manipulation", "Verification Discipline"],
    status: "locked",
  },
  {
    id: "gate-04",
    code: "Gate 04",
    title: "Excel Accuracy Drill",
    description:
      "Timed spreadsheet block focused on references, functions, formatting, sorting, and output control.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Expose formula leaks and weak verification habits.",
    rubricFocus: ["Accuracy", "Instruction Control", "Time Control"],
    status: "locked",
  },
  {
    id: "gate-05",
    code: "Gate 05",
    title: "Notebook and Integration Control",
    description:
      "Default later-model paper block focused on notebook tasks and cross-application integration under exam pressure.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Mirror the current N5 paper structure where notebook and integration form the final practical block.",
    rubricFocus: ["Manipulation", "Instruction Control", "Verification Discipline", "Time Control"],
    status: "locked",
  },
  {
    id: "gate-06",
    code: "Gate 06",
    title: "Integrated Timed Paper",
    description:
      "Final pre-internal assessment paper mirror using the selected paper era rather than a generic mixed test.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Force exam-ready behaviour against the actual historical paper structure being targeted.",
    rubricFocus: ["Accuracy", "Manipulation", "Time Control"],
    status: "locked",
  },
];

function buildRubricScores(assessment: InterventionAssessment, attempt: AttemptState) {
  const questions = assessment.questions ?? [];

  return rubricDescriptors.map<AttemptRubricScore>((descriptor) => {
    const categoryQuestions = questions.filter(
      (question) => question.rubricCategory === descriptor.code
    );
    const available = categoryQuestions.reduce((sum, question) => sum + question.marks, 0);
    const earned = categoryQuestions.reduce((sum, question) => {
      const selected = attempt.answers[question.id];
      return selected === question.correctIndex ? sum + question.marks : sum;
    }, 0);

    return {
      code: descriptor.code,
      title: descriptor.title,
      earned,
      available,
    };
  });
}

function buildDeductions(assessment: InterventionAssessment, attempt: AttemptState) {
  const deductions: AttemptDeduction[] = [];
  const applied = new Set<string>();

  for (const question of assessment.questions ?? []) {
    const selected = attempt.answers[question.id];
    if (selected === question.correctIndex) {
      continue;
    }

    const deduction = criticalLeakDeductions[question.leak];
    if (!deduction || applied.has(deduction.code)) {
      continue;
    }

    deductions.push(deduction);
    applied.add(deduction.code);
  }

  return deductions;
}

function buildLeakCounts(assessment: InterventionAssessment, attempt: AttemptState) {
  const leakCounts: Partial<Record<LeakCode, number>> = {};

  for (const question of assessment.questions ?? []) {
    const selected = attempt.answers[question.id];
    if (selected === question.correctIndex) {
      continue;
    }

    leakCounts[question.leak] = (leakCounts[question.leak] ?? 0) + 1;
  }

  return leakCounts;
}

function buildReadinessBand(percent: number): AttemptResultSummary["readinessBand"] {
  if (percent >= 80) {
    return "exam_ready";
  }
  if (percent >= 65) {
    return "developing";
  }
  if (percent >= 50) {
    return "unstable";
  }
  return "critical";
}

export function scoreAttempt(assessment: InterventionAssessment, attempt: AttemptState) {
  const available = assessment.totalMarks ?? (assessment.questions ?? []).reduce((sum, question) => sum + question.marks, 0);
  const rubricScores = buildRubricScores(assessment, attempt);
  const rawScore = rubricScores.reduce((sum, item) => sum + item.earned, 0);
  const deductions = buildDeductions(assessment, attempt);
  const deductionTotal = deductions.reduce((sum, item) => sum + item.points, 0);
  const score = Math.max(rawScore - deductionTotal, 0);
  const percent = available > 0 ? Math.round((score / available) * 100) : 0;
  const leakCounts = buildLeakCounts(assessment, attempt);
  const recommendedFocus = Object.entries(leakCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([leak]) => leak as LeakCode);

  const result: AttemptResultSummary = {
    percent,
    rawScore,
    deductionTotal,
    readinessBand: buildReadinessBand(percent),
    rubricScores,
    deductions,
    recommendedFocus,
  };

  return {
    score,
    total: available,
    leakCounts,
    result,
  };
}

export function getReadinessLabel(readinessBand: AttemptResultSummary["readinessBand"]) {
  switch (readinessBand) {
    case "exam_ready":
      return "Exam-ready";
    case "developing":
      return "Developing";
    case "unstable":
      return "Unstable";
    default:
      return "Critical";
  }
}
