import type { InterventionAssessment } from "@/lib/n5Intervention";
import type { InterventionQuestion } from "@/lib/n5Intervention";
import { getAssessmentEvidencePlan, getAssessmentResourcePlan } from "@/lib/contentRegistry";
import { catGates, type CatGate } from "@/lib/catGateLibrary";
import type { LeakCode, RubricCategoryCode } from "@/lib/interventionAttempt";

export const catApplicationDescriptors = [
  {
    label: "WORD_CORE",
    title: "Word Processing Gate",
    scope: "Paper 1 practical",
    lens:
      "Presentation and formatting discipline. Marks come from exact execution of layout, fields, references, forms, merge logic, and output control.",
  },
  {
    label: "EXCEL_CORE",
    title: "Spreadsheet Gate",
    scope: "Paper 1 practical",
    lens:
      "Analytical execution. Marks depend on function choice, copy-safe formulas, validation, chart control, and correct reading of spreadsheet instructions.",
  },
  {
    label: "ACCESS_CORE",
    title: "Database Gate",
    scope: "Paper 1 practical",
    lens:
      "Data-structure control. The student must think in fields, types, keys, validation, query criteria, calculated logic, and report output.",
  },
  {
    label: "HTML_CORE",
    title: "HTML and Web Gate",
    scope: "Paper 1 practical",
    lens:
      "Structure-and-syntax control. Marks come from correct tags, attributes, paths, linking, tables, and browser-facing output rather than document-style editing.",
  },
  {
    label: "THEORY_CORE",
    title: "Theory Gate",
    scope: "Paper 2 theory",
    lens:
      "Concept explanation and interpretation. The student must answer in correct CAT terminology, explain reasoning, and decode scenario wording accurately.",
  },
  {
    label: "INTEGRATION_MASTERY",
    title: "Mastery Exam",
    scope: "Cross-application integration",
    lens:
      "Workflow control under pressure. The student must combine multiple applications and maintain accuracy, evidence, and instruction control across the whole task chain.",
  },
];

const validCatLeakCodes = new Set<LeakCode>([
  "SCREENSHOT_EVIDENCE",
  "INSTRUCTION_CONTROL",
  "THEORY_EXPLANATION",
  "TIME_DISCIPLINE",
  "INTEGRATION_CONTROL",
]);

function asCatLeakCode(value: string): LeakCode {
  return validCatLeakCodes.has(value as LeakCode) ? (value as LeakCode) : "INSTRUCTION_CONTROL";
}

function distributeMarks(questionCount: number, index: number) {
  const base = Math.floor(100 / questionCount);
  const remainder = 100 - base * questionCount;
  return base + (index < remainder ? 1 : 0);
}

function buildCatQuestionBank(gate: CatGate): InterventionQuestion[] {
  const gateLeak = asCatLeakCode(gate.leakCode);
  const questions: InterventionQuestion[] = [
    {
      id: `${gate.id}-sim-q1`,
      prompt: `Which guided CAT simulator decision best fits ${gate.learnerTitle}?`,
      options: [
        gate.learnerTask,
        "Skip evidence and wait for the lecturer to infer the method.",
        "Use a memorised answer without matching the scenario.",
        "Open the next application before the proof is complete.",
      ],
      correctIndex: 0,
      leak: gateLeak,
      rationale: gate.lecturerAssessment,
      rubricCategory: "INSTRUCTION_CONTROL",
      marks: 1,
    },
    {
      id: `${gate.id}-evidence-q1`,
      prompt: "Which evidence item belongs in this CAT source-led gate?",
      options: [
        gate.evidence[0] ?? "source evidence",
        "attendance only",
        "unverified final answer",
        "unrelated Nated progression note",
      ],
      correctIndex: 0,
      leak: gateLeak,
      rationale: `CAT evidence must be lecturer-markable: ${gate.evidence.join(", ")}.`,
      rubricCategory: "VERIFICATION_DISCIPLINE" as RubricCategoryCode,
      marks: 1,
    },
    {
      id: `${gate.id}-progression-q1`,
      prompt: "Which progression rule is CAT-specific in this first wave?",
      options: [
        "Foundation repair, Guided CAT drill, NSC exam proof, then IED integration task.",
        "ELIM 15, ELIM 18, Level 4/5 only.",
        "Open every application task at the same time.",
        "Theory is ignored until the final paper.",
      ],
      correctIndex: 0,
      leak: "TIME_DISCIPLINE",
      rationale:
        "CAT may use IED because it is an NSC stream with integration across practical and theory demands.",
      rubricCategory: "TIME_CONTROL" as RubricCategoryCode,
      marks: 1,
    },
    {
      id: `${gate.id}-ied-q1`,
      prompt: "What must the IED integration task prove?",
      options: [
        "The learner can connect this gate to a later Word, Excel, Access, HTML, or theory decision.",
        "The learner can repeat a definition without evidence.",
        "The learner can bypass lecturer release.",
        "The learner can use N5 rules as a CAT substitute.",
      ],
      correctIndex: 0,
      leak: "INTEGRATION_CONTROL",
      rationale:
        "IED is reserved for NSC-style CAT integration where the learner must connect a decision across applications or theory.",
      rubricCategory: "MANIPULATION" as RubricCategoryCode,
      marks: 1,
    },
  ];

  return questions.map((question, index) => ({
    ...question,
    marks: distributeMarks(questions.length, index),
  }));
}

function buildCatGateAssessments(gates: CatGate[]): InterventionAssessment[] {
  return gates.map((gate, index) => ({
    id: gate.id,
    code: gate.gateLabel,
    title: gate.learnerTitle,
    description: gate.learnerTask,
    durationMinutes: gate.id.includes("theory") ? 60 : 45,
    readingWindowMinutes: 10,
    target: gate.integrationFocus,
    rubricFocus: [
      "Accuracy",
      "Instruction Control",
      "Verification Discipline",
      "IED integration task",
    ],
    status: index === 0 ? "available" : "locked",
    totalMarks: 100,
    mode: gate.id.includes("theory") ? "theory" : "hybrid",
    applicationLabel: "CAT_SOURCE_LED",
    examScopeLabel: gate.paper,
    examLens:
      "CAT source-led first wave keeps evidence discipline and theory explanation separate from N5/N6 while reusing the intervention engine.",
    descriptors: [
      gate.integrationFocus,
      gate.lecturerAssessment,
      `Leak identifier: ${gate.leakCode}`,
      "Guided CAT simulator first; Office and Access upload workflows come later.",
    ],
    progressionSteps: gate.progression,
    studyGuideReference: [
      "CAT_NSC repo-local source pack",
      "CAT Lecturer Gate Pack",
      ...gate.primarySources.map((source) => source.label),
    ],
    masteryRole: "application_gate",
    requiresCompletionOf: index > 0 ? [gates[index - 1].id] : undefined,
    evidenceRequired: gate.evidence,
    nextAction:
      gate.progression[3] ??
      "Complete the IED integration task after the guided CAT drill and NSC exam proof.",
    ...getAssessmentResourcePlan(gate.id),
    extractedEvidenceIds: getAssessmentEvidencePlan(gate.id),
    questions: buildCatQuestionBank(gate),
  }));
}

export const catAssessments: InterventionAssessment[] = [
  ...buildCatGateAssessments(catGates),
  {
    id: "cat-gate-word",
    code: "CAT G01",
    title: "Word Application Gate",
    description:
      "Application-specific CAT Paper 1 gate for Word processing. Tasks progress in paper order, and the final task is a full Word combination under memo-style demands.",
    durationMinutes: 65,
    readingWindowMinutes: 10,
    target:
      "Build independent control over Word instructions, then finish with a full-scale Word capstone before the student moves on.",
    rubricFocus: [
      "Accuracy",
      "Manipulation",
      "Instruction Control",
      "Verification Discipline",
    ],
    status: "available",
    totalMarks: 100,
    mode: "practical",
    applicationLabel: "WORD_CORE",
    examScopeLabel: "Paper 1 practical",
    examLens:
      "Presentation and formatting discipline. The student earns marks by following layout, reference, form, and merge instructions exactly.",
    descriptors: [
      "file metadata and evidence where practical wording requires it",
      "styles, sectioning, pagination, and references",
      "forms, bookmarks, hyperlinks, mail merge, and linked objects",
      "final Word-only combination task that mirrors the application block in a full paper",
    ],
    progressionSteps: [
      "Read the instruction verbs and identify the Word tool or feature being tested.",
      "Execute short controlled tasks in the same order a CAT paper normally escalates complexity.",
      "Complete a final Word combination task that forces multiple features into one deliverable.",
    ],
    studyGuideReference: [
      "Via Afrika Grade 12 CAT Study Guide: Word processing Unit 1 to Unit 3",
    ],
    masteryRole: "application_gate",
    questions: [
      {
        id: "cat-word-q1",
        prompt:
          "If the paper asks for an automatic table of contents, what must already be applied correctly before the TOC is inserted?",
        options: [
          "Heading styles",
          "Page border styles",
          "WordArt text",
          "Track changes comments",
        ],
        correctIndex: 0,
        leak: "WORD_LAYOUT",
        rationale:
          "A CAT TOC depends on correct heading styles. Students lose marks when they format headings manually instead.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "cat-word-q2",
        prompt:
          "A Word task says 'insert a bookmark and create an internal hyperlink'. What is the correct control principle?",
        options: [
          "Create the bookmark target first, then link to it",
          "Insert a chart first, then the bookmark",
          "Use print preview to generate the link",
          "Convert the document to PDF before linking",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale:
          "CAT often rewards the correct workflow, not only the final appearance of the document.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 10,
      },
      {
        id: "cat-word-q3",
        prompt:
          "Which feature is most likely being tested if a CAT memo expects a data source, merge fields, preview, and completed output?",
        options: ["Mail merge", "WordArt", "SmartArt", "Track formatting"],
        correctIndex: 0,
        leak: "MAIL_MERGE",
        rationale:
          "That full sequence is the standard mail-merge chain that CAT practical papers mark step by step.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "cat-word-q4",
        prompt:
          "The best reason to verify page numbering, section breaks, and orientation before moving on is that...",
        options: [
          "those layout errors can destroy easy marks across the whole Word block",
          "the spell checker will fix them",
          "they matter only in PowerPoint",
          "the database task depends on them directly",
        ],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale:
          "CAT practical marking punishes output and pagination errors even when the content is mostly correct.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
    ],
  },
  {
    id: "cat-gate-excel",
    code: "CAT G02",
    title: "Spreadsheet Application Gate",
    description:
      "Application-specific CAT Paper 1 gate for Excel. Tasks escalate from formula control to validation, charting, and a full spreadsheet combination task.",
    durationMinutes: 65,
    readingWindowMinutes: 10,
    target:
      "Train function selection, formula integrity, spreadsheet interpretation, and chart/output control before cross-application work begins.",
    rubricFocus: ["Accuracy", "Manipulation", "Instruction Control"],
    status: "locked",
    totalMarks: 100,
    mode: "practical",
    applicationLabel: "EXCEL_CORE",
    examScopeLabel: "Paper 1 practical",
    examLens:
      "Analytical execution. Formula logic, cell references, validation, chart formatting, and instruction-reading must all stay stable under pressure.",
    descriptors: [
      "formula and function reading",
      "copy-safe references and structured calculations",
      "validation, conditional formatting, and chart control",
      "final spreadsheet combination task covering analysis and presentation together",
    ],
    progressionSteps: [
      "Decode which function or spreadsheet method the wording is actually asking for.",
      "Build intermediate calculations safely so copied formulas remain correct.",
      "Finish with a full spreadsheet block that mixes calculations, validation, and chart interpretation.",
    ],
    studyGuideReference: [
      "Via Afrika Grade 12 CAT Study Guide: Spreadsheets Unit 1 to Unit 3",
    ],
    masteryRole: "application_gate",
    requiresCompletionOf: ["cat-gate-word"],
  },
  {
    id: "cat-gate-access",
    code: "CAT G03",
    title: "Database Application Gate",
    description:
      "Application-specific CAT Paper 1 gate for Access. Tasks move from field design into validation, query logic, reports, and a full database combination task.",
    durationMinutes: 60,
    readingWindowMinutes: 10,
    target:
      "Stabilise database design thinking so the student can interpret criteria and report requirements without guessing.",
    rubricFocus: ["Accuracy", "Manipulation", "Verification Discipline"],
    status: "locked",
    totalMarks: 100,
    mode: "practical",
    applicationLabel: "ACCESS_CORE",
    examScopeLabel: "Paper 1 practical",
    examLens:
      "Data-structure control. Access marks come from correct field properties, validation rules, query criteria, and meaningful report output.",
    descriptors: [
      "field types, sizes, keys, and validation",
      "imports and data integrity",
      "query criteria, calculated fields, and reports",
      "final database combination task that mirrors full application demands",
    ],
    progressionSteps: [
      "Identify the table-design or datasheet requirement first.",
      "Translate practical wording into field, query, and report logic.",
      "Complete a full database combination task that links design, query, and output.",
    ],
    studyGuideReference: [
      "Via Afrika Grade 12 CAT Study Guide: Databases Unit 1",
    ],
    masteryRole: "application_gate",
    requiresCompletionOf: ["cat-gate-excel"],
  },
  {
    id: "cat-gate-html",
    code: "CAT G04",
    title: "HTML and Web Application Gate",
    description:
      "Application-specific CAT Paper 1 gate for HTML. Tasks progress from structure and paths into tables, links, assets, and a full HTML combination task.",
    durationMinutes: 55,
    readingWindowMinutes: 10,
    target:
      "Remove syntax, path, and browser-output errors before the student is expected to integrate HTML with the rest of the practical paper.",
    rubricFocus: ["Accuracy", "Manipulation", "Instruction Control"],
    status: "locked",
    totalMarks: 100,
    mode: "practical",
    applicationLabel: "HTML_CORE",
    examScopeLabel: "Paper 1 practical",
    examLens:
      "Structure-and-syntax control. The student must think like a coder, not like a document editor, and verify actual browser behaviour.",
    descriptors: [
      "HTML structure and document skeleton",
      "images, links, tables, comments, and attributes",
      "path control and browser checking",
      "final HTML combination task that mirrors the web block in a real paper",
    ],
    progressionSteps: [
      "Read the required output and identify which tags and attributes control it.",
      "Build the page in small verifiable steps instead of guessing full markup.",
      "Complete a final HTML combination task that includes assets, links, and layout structure together.",
    ],
    studyGuideReference: [
      "Via Afrika Grade 12 CAT Study Guide: HTML/Web design Unit 1 and Unit 2",
    ],
    masteryRole: "application_gate",
    requiresCompletionOf: ["cat-gate-access"],
  },
  {
    id: "cat-gate-theory",
    code: "CAT G05",
    title: "Theory Interpretation Gate",
    description:
      "Dedicated CAT Paper 2 gate. Theory is separated from practical unless it directly improves practical judgement, vocabulary, or interpretation.",
    durationMinutes: 60,
    readingWindowMinutes: 10,
    target:
      "Force correct CAT terminology, full-sentence reasoning, and scenario interpretation before the final mastery exam unlocks.",
    rubricFocus: ["Accuracy", "Instruction Control", "Time Control"],
    status: "locked",
    totalMarks: 100,
    mode: "theory",
    applicationLabel: "THEORY_CORE",
    examScopeLabel: "Paper 2 theory",
    examLens:
      "Concept explanation and interpretation. The student must read what the question is asking, then answer in proper CAT language.",
    descriptors: [
      "systems technologies",
      "internet and network technologies",
      "information management and PAT support theory",
      "theory only where it strengthens practical judgement and final exam readiness",
    ],
    progressionSteps: [
      "Decode command words and mark allocation before answering.",
      "Answer short conceptual items with exact CAT terminology.",
      "Finish with longer scenario responses that require explanation instead of one-word recall.",
    ],
    studyGuideReference: [
      "Via Afrika Grade 12 CAT Study Guide: Systems technologies, Network technologies, Internet technologies, Information management and PAT",
    ],
    masteryRole: "application_gate",
    requiresCompletionOf: ["cat-gate-html"],
  },
  {
    id: "cat-gate-mastery",
    code: "CAT G06",
    title: "Cross-Application Mastery Exam",
    description:
      "Final CAT unlock. This mastery exam opens only after the Word, Excel, Access, HTML, and theory gates are completed. It tests cross-application integration at realistic exam pressure.",
    durationMinutes: 90,
    readingWindowMinutes: 15,
    target:
      "Prove independent CAT readiness across applications, with workflow discipline strong enough for a full paper environment.",
    rubricFocus: [
      "Accuracy",
      "Manipulation",
      "Instruction Control",
      "Time Control",
      "Verification Discipline",
    ],
    status: "locked",
    totalMarks: 100,
    mode: "hybrid",
    applicationLabel: "INTEGRATION_MASTERY",
    examScopeLabel: "Cross-application integration",
    examLens:
      "Workflow control under pressure. The student must move correctly between applications without losing marks through evidence, naming, timing, or output checks.",
    descriptors: [
      "cross-application integration",
      "practical + theory judgement where theory supports execution",
      "realistic final-paper decision making",
      "mastery exam unlock only after every application gate is completed",
    ],
    progressionSteps: [
      "Read the full scenario and identify which application owns each deliverable.",
      "Sequence work to protect easy marks first and reduce late-paper collapse.",
      "Verify every output before submission because small integration errors cascade across the full exam.",
    ],
    studyGuideReference: [
      "Via Afrika Grade 12 CAT Study Guide: cross-reference Word, Spreadsheets, Databases, HTML, Information management and PAT",
    ],
    masteryRole: "mastery_exam",
    requiresCompletionOf: [
      "cat-gate-word",
      "cat-gate-excel",
      "cat-gate-access",
      "cat-gate-html",
      "cat-gate-theory",
    ],
  },
];
