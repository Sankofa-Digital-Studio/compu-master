import type { InterventionAssessment } from "@/lib/n5Intervention";

export const catAssessments: InterventionAssessment[] = [
  {
    id: "cat-gate-c01",
    code: "CAT C01",
    title: "Paper 1 Orientation and File Evidence",
    description:
      "Opening CAT gate focused on folder control, screenshot evidence, and practical paper discipline.",
    durationMinutes: 60,
    readingWindowMinutes: 10,
    target:
      "Stop avoidable CAT practical losses from file-path confusion, screenshot omissions, and weak evidence control.",
    rubricFocus: ["Accuracy", "Instruction Control", "Verification Discipline"],
    status: "available",
    totalMarks: 100,
    questions: [
      {
        id: "catq1",
        prompt:
          "Which omission most directly costs CAT Paper 1 method marks even when output is mostly correct?",
        options: ["Missing screenshot evidence", "Changing the desktop theme", "Using lowercase headings", "Saving to Downloads first"],
        correctIndex: 0,
        leak: "SCREENSHOT_EVIDENCE",
        rationale: "CAT practical marking often checks evidence of method, not just the final artifact.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "catq2",
        prompt:
          "Which CAT practical area is clearly subject-specific and not just a renamed N5 or N6 task?",
        options: ["HTML structure", "Page orientation", "File rename", "Print preview"],
        correctIndex: 0,
        leak: "HTML_SYNTAX",
        rationale: "HTML is a distinct CAT-only practical competence in this platform.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "catq3",
        prompt:
          "If a CAT task combines Word, Excel, Database, and HTML outputs, which leak does that most strongly test?",
        options: ["Integration control", "Ribbon navigation", "Notebook workflow", "Mail merge only"],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "CAT requires cross-application integration, not isolated single-app execution.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "catq4",
        prompt:
          "What is the correct response to a CAT Paper 2 scenario question?",
        options: [
          "Answer in correct CAT terminology with explanation",
          "List one word only",
          "Ignore the scenario and define any term",
          "Copy a heading without context",
        ],
        correctIndex: 0,
        leak: "THEORY_EXPLANATION",
        rationale: "CAT theory marks depend on explanation quality, not only recall.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 10,
      },
    ],
  },
  {
    id: "cat-gate-c02",
    code: "CAT C02",
    title: "Word Processing Mirror",
    description:
      "CAT Paper 1 practical gate for advanced Word processing aligned to memo-style demands.",
    durationMinutes: 60,
    readingWindowMinutes: 10,
    target: "Reduce advanced Word task losses in CAT practical work.",
    rubricFocus: ["Accuracy", "Manipulation", "Verification Discipline"],
    status: "locked",
  },
  {
    id: "cat-gate-c03",
    code: "CAT C03",
    title: "Spreadsheet Mirror",
    description:
      "CAT practical spreadsheet block with logic, charting, validation, and interpretation focus.",
    durationMinutes: 60,
    readingWindowMinutes: 10,
    target: "Expose CAT spreadsheet interpretation and function weakness under exam wording.",
    rubricFocus: ["Accuracy", "Manipulation", "Instruction Control"],
    status: "locked",
  },
  {
    id: "cat-gate-c04",
    code: "CAT C04",
    title: "Database and Query Control",
    description:
      "CAT database gate for criteria, query logic, reports, and calculated fields.",
    durationMinutes: 60,
    readingWindowMinutes: 10,
    target: "Address CAT-specific database mark loss before the full mock.",
    rubricFocus: ["Accuracy", "Manipulation", "Verification Discipline"],
    status: "locked",
  },
  {
    id: "cat-gate-c05",
    code: "CAT C05",
    title: "HTML and Integration",
    description:
      "CAT-only practical gate for HTML structure and cross-application integration.",
    durationMinutes: 60,
    readingWindowMinutes: 10,
    target: "Cover the clearest CAT-only practical gap before the practical paper.",
    rubricFocus: ["Accuracy", "Manipulation", "Instruction Control"],
    status: "locked",
  },
  {
    id: "cat-gate-c06",
    code: "CAT C06",
    title: "Paper 2 Theory Pressure Block",
    description:
      "CAT theory gate for systems technologies, networks, digital citizenship, and extended explanation quality.",
    durationMinutes: 60,
    readingWindowMinutes: 10,
    target: "Train CAT terminology and explanation quality rather than shallow recall.",
    rubricFocus: ["Accuracy", "Instruction Control", "Time Control"],
    status: "locked",
  },
];
