import type {
  AttemptDeduction,
  AttemptResultSummary,
  AttemptRubricScore,
  AttemptState,
  LeakCode,
  RubricCategoryCode,
} from "@/lib/interventionAttempt";
import { getAssessmentResourcePlan } from "@/lib/contentRegistry";
import { getAssessmentEvidencePlan } from "@/lib/contentRegistry";
import { nated5ReadyGates, type Nated5Gate } from "@/lib/nated5GateLibrary";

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
  sourceAssetIds?: string[];
  remediationAssetIds?: string[];
  sourceRationale?: string;
  extractedEvidenceIds?: string[];
  moduleId?: string;
  sectionCode?: string;
  progressState?: "Not Started" | "Learning" | "Practice" | "Ready for Mini-Exam" | "Needs Review";
  evidenceRequired?: string[];
  nextAction?: string;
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

const validLeakCodes = new Set<LeakCode>([
  "RIBBON_NAV",
  "THEORY_RECALL",
  "FILE_MGMT",
  "WORD_LAYOUT",
  "MAIL_MERGE",
  "EXCEL_REFERENCING",
  "EXCEL_FUNCTIONS",
  "SORT_FILTER",
  "PRINT_OUTPUT",
  "INSTRUCTION_CONTROL",
  "TIME_DISCIPLINE",
  "NOTEBOOK_WORKFLOW",
  "COMMUNICATION_THEORY",
  "CLOUD_COLLAB",
  "DATABASE_LOGIC",
  "HTML_SYNTAX",
  "INTEGRATION_CONTROL",
  "THEORY_EXPLANATION",
  "SCREENSHOT_EVIDENCE",
]);

function asLeakCode(value: string): LeakCode {
  return validLeakCodes.has(value as LeakCode) ? (value as LeakCode) : "INSTRUCTION_CONTROL";
}

function uniqueGateItems(items: Array<string | undefined | null>, limit: number) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const normalized = item?.replace(/\s+/g, " ").trim();
    if (!normalized || normalized.length < 12 || seen.has(normalized.toLowerCase())) {
      continue;
    }
    seen.add(normalized.toLowerCase());
    result.push(normalized);
    if (result.length >= limit) {
      break;
    }
  }
  return result;
}

function buildDistractors(correct: string, gate: Nated5Gate) {
  return [
    correct,
    "Answer from memory without checking the source pack or scenario clue.",
    `Use an unrelated ${gate.topic} term and move to the next gate without evidence.`,
    "Submit generic proof that does not match the required lecturer evidence.",
  ];
}

function distributeMarks(questionCount: number, index: number) {
  const base = Math.floor(100 / questionCount);
  const remainder = 100 - base * questionCount;
  return base + (index < remainder ? 1 : 0);
}

function buildSourceCueQuestion(gate: Nated5Gate, cue: string, index: number): InterventionQuestion {
  const gateLeak = asLeakCode(gate.leakCode);
  return {
    id: `${gate.id}-q${index + 1}`,
    prompt: `Which DOCX-derived source clue belongs in ${gate.learnerTitle}?`,
    options: buildDistractors(cue, gate),
    correctIndex: 0,
    leak: gateLeak,
    rationale: `This question is drawn from the source pack cue: ${cue}`,
    rubricCategory: "INSTRUCTION_CONTROL",
    marks: 1,
  };
}

function buildNated5QuestionBank(gate: Nated5Gate): InterventionQuestion[] {
  const gateLeak = asLeakCode(gate.leakCode);
  const sourceCues = uniqueGateItems(
    [
      ...gate.primarySnippet,
      ...gate.syllabusSnippet,
      gate.syllabusFocus,
      gate.learnerTask,
      gate.lecturerAssessment,
      ...gate.primarySources.map((source) => `Primary source: ${source.label}`),
      ...gate.assessmentSources.map((source) => `Assessment source: ${source.label}`),
    ],
    14
  );
  const evidenceCues = uniqueGateItems(gate.evidence, 5);
  const progressionCues = uniqueGateItems(gate.progression, 5);

  const questions: InterventionQuestion[] = [
    ...sourceCues.map((cue, index) => buildSourceCueQuestion(gate, cue, index)),
    ...evidenceCues.map((cue, index) => ({
      id: `${gate.id}-evidence-q${index + 1}`,
      prompt: `Which evidence item must be visible before ${gate.gateLabel} is treated as lecturer-markable?`,
      options: buildDistractors(cue, gate),
      correctIndex: 0,
      leak: gateLeak,
      rationale: `The lecturer evidence list for this gate includes: ${cue}`,
      rubricCategory: "VERIFICATION_DISCIPLINE" as RubricCategoryCode,
      marks: 1,
    })),
    ...progressionCues.map((cue, index) => ({
      id: `${gate.id}-progression-q${index + 1}`,
      prompt: "Which progression step is part of this gate's CBT path?",
      options: buildDistractors(cue, gate),
      correctIndex: 0,
      leak: index === 0 ? "TIME_DISCIPLINE" : gateLeak,
      rationale: "The source-led flow must move from Guided recovery to Supported application to Independent exam proof before release.",
      rubricCategory: "TIME_CONTROL" as RubricCategoryCode,
      marks: 1,
    })),
    {
      id: `${gate.id}-leak-q1`,
      prompt: "Which leak identifier should the lecturer use if this gate fails?",
      options: [
        gate.leakCode,
        "NO_LEAK_RECORDED",
        "ATTENDANCE_ONLY",
        "UNRELATED_TOPIC",
      ],
      correctIndex: 0,
      leak: gateLeak,
      rationale: `This source-led gate is mapped to ${gate.leakCode}.`,
      rubricCategory: "ACCURACY",
      marks: 1,
    },
    {
      id: `${gate.id}-explanation-q1`,
      prompt: "What is the strongest learner explanation style for this source-led gate?",
      options: [
        "Name the concept, quote the scenario clue in own words, and explain why the evidence proves it.",
        "Write only the final answer word.",
        "Describe a different topic that feels easier.",
        "Use formatting to hide an incomplete answer.",
      ],
      correctIndex: 0,
      leak: "THEORY_EXPLANATION",
      rationale:
        "The lecturer pack expects a simple conceptual why that can be marked against source evidence.",
      rubricCategory: "MANIPULATION",
      marks: 1,
    },
  ];

  return questions.map((question, index) => ({
    ...question,
    marks: distributeMarks(questions.length, index),
  }));
}

function buildNated5GateAssessments(gates: Nated5Gate[]): InterventionAssessment[] {
  return gates.map((gate, index) => {
    const previousGate = index > 0 ? gates[index - 1] : null;
    const isMastery = gate.id.endsWith("mastery");
    const gateLeak = asLeakCode(gate.leakCode);

    return {
      id: gate.id,
      moduleId: gate.id,
      sectionCode: gate.section.replace(/^Section\s+/i, ""),
      progressState: isMastery ? "Ready for Mini-Exam" : "Practice",
      evidenceRequired: gate.evidence,
      nextAction:
        gate.progression[2] ??
        "Complete source-backed evidence, then request lecturer release review.",
      code: gate.gateLabel,
      title: gate.learnerTitle,
      description: gate.learnerTask,
      durationMinutes: isMastery ? 60 : 35,
      readingWindowMinutes: 8,
      target: gate.syllabusFocus,
      rubricFocus: [
        "Source evidence",
        "Instruction Control",
        "Lecturer-markable explanation",
        gateLeak.replaceAll("_", " "),
      ],
      status: "locked",
      totalMarks: 100,
      mode: gate.topic === "Topic 1" ? "theory" : "hybrid",
      applicationLabel: "NATED_5_SOURCE_LED",
      examScopeLabel: `${gate.topic} ${gate.section}`,
      examLens:
        "This live gate is a section-level diagnostic sample from the Nated_5 source pack, not proof that the whole topic is complete. Broad DOCX coverage is handled through the section gate sequence and the mastery gate.",
      descriptors: [
        gate.syllabusFocus,
        gate.lecturerAssessment,
        "Online question count checks the rendered gate only; source coverage remains tied to the full section pack and lecturer evidence.",
        `Leak identifier: ${gate.leakCode}`,
      ],
      progressionSteps: gate.progression,
      studyGuideReference: [
        "Nated 5 source-led learner gates",
        "Nated 5 lecturer gate pack",
        ...gate.primarySources.map((source) => source.label),
      ],
      masteryRole: isMastery ? "mastery_exam" : "application_gate",
      requiresCompletionOf: previousGate ? [previousGate.id] : ["gate-01"],
      ...getAssessmentResourcePlan(gate.id),
      extractedEvidenceIds: getAssessmentEvidencePlan(gate.id),
      questions: buildNated5QuestionBank(gate),
    };
  });
}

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

const coreN5Assessments: InterventionAssessment[] = [
  {
    id: "gate-01",
    moduleId: "topic1-section1",
    sectionCode: "1",
    progressState: "Learning",
    evidenceRequired: ["short-theory-response"],
    nextAction: "Stabilize command naming and concept recall before moving into applied sections.",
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
    ...getAssessmentResourcePlan("gate-01"),
    extractedEvidenceIds: getAssessmentEvidencePlan("gate-01"),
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
    id: "gate-01b",
    moduleId: "topic2-section1a",
    sectionCode: "1A",
    progressState: "Practice",
    evidenceRequired: ["short-theory-response", "trigger-table-response"],
    nextAction: "Classify LAN/MAN/WAN scenarios with reasoned justification before progressing.",
    code: "Gate 01B",
    title: "Topic 2 Network Classification Gate",
    description:
      "Topic 2 section 1A gate focused on network-type classification and scenario interpretation.",
    durationMinutes: 45,
    readingWindowMinutes: 8,
    target:
      "Stabilize theory interpretation for LAN, MAN, WAN, and Internet-as-WAN exam scenarios.",
    rubricFocus: ["Accuracy", "Instruction Control", "Verification Discipline"],
    status: "locked",
    totalMarks: 30,
    mode: "theory",
    applicationLabel: "CBT network classification",
    examScopeLabel: "Topic 2 Section 1A",
    examLens:
      "Every item must be answered by finding the coverage clue first, then choosing the network type and checking the justification.",
    descriptors: [
      "LAN: one room, one office, one building, or one campus-sized local area.",
      "MAN: multiple sites across one town, city, or metropolitan area.",
      "WAN: branches across provinces, countries, or global Internet-style distance.",
      "Internet: treated as a global WAN context in this N5 section.",
    ],
    progressionSteps: [
      "Guided recovery: remove impossible options by checking whether the scenario is local, city-wide, or wide-area.",
      "Supported application: choose the best remaining network type and attach the coverage clue.",
      "Independent exam proof: write a complete classification answer with the network type, clue, and one-sentence reason.",
    ],
    studyGuideReference: [
      "Topic 2 Section 1A student CBT guide",
      "Topic 2 Section 1A lecturer script and leak identifier",
    ],
    masteryRole: "application_gate",
    requiresCompletionOf: ["gate-01"],
    ...getAssessmentResourcePlan("gate-01b"),
    extractedEvidenceIds: getAssessmentEvidencePlan("gate-01b"),
    questions: [
      {
        id: "g1bq1",
        prompt: "A network that covers one school lab and adjacent office is usually classified as?",
        options: ["LAN", "MAN", "WAN", "PAN"],
        correctIndex: 0,
        leak: "THEORY_RECALL",
        rationale: "A local, limited-area setup is LAN.",
        rubricCategory: "ACCURACY",
        marks: 4,
      },
      {
        id: "g1bq2",
        prompt: "A city municipality links multiple offices across one metro area. Best classification?",
        options: ["LAN", "MAN", "WAN", "VPN only"],
        correctIndex: 1,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Metro/city-wide coverage maps to MAN.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 4,
      },
      {
        id: "g1bq3",
        prompt: "A bank links branches across multiple provinces and countries. This is:",
        options: ["LAN", "MAN", "WAN", "Intranet only"],
        correctIndex: 2,
        leak: "THEORY_RECALL",
        rationale: "Wide-area distributed coverage is WAN.",
        rubricCategory: "ACCURACY",
        marks: 4,
      },
      {
        id: "g1bq4",
        prompt: "Which response is exam-strong for network classification questions?",
        options: [
          "Write acronym only",
          "Name network type and justify with coverage clue",
          "List unrelated hardware devices",
          "Skip reason if time is short",
        ],
        correctIndex: 1,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Marks require classification plus justification.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 6,
      },
      {
        id: "g1bq5",
        prompt: "The Internet is usually treated as what in this topic scope?",
        options: ["LAN", "MAN", "WAN", "Not a network"],
        correctIndex: 2,
        leak: "THEORY_RECALL",
        rationale: "Internet is treated as global WAN context for this section.",
        rubricCategory: "ACCURACY",
        marks: 4,
      },
      {
        id: "g1bq6",
        prompt: "If a scenario gives the clue 'single building', the most likely answer is:",
        options: ["LAN", "MAN", "WAN", "Cannot decide"],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Coverage clues drive the classification decision.",
        rubricCategory: "MANIPULATION",
        marks: 4,
      },
      {
        id: "g1bq7",
        prompt: "If a learner confuses MAN and WAN, what should be checked first?",
        options: [
          "Keyboard shortcut list",
          "Coverage area words in the scenario",
          "Printer settings",
          "Spreadsheet formulas",
        ],
        correctIndex: 1,
        leak: "TIME_DISCIPLINE",
        rationale: "Reading coverage clues first prevents classification errors.",
        rubricCategory: "TIME_CONTROL",
        marks: 4,
      },
    ],
  },
  {
    id: "gate-01b2",
    moduleId: "topic2-section1b",
    sectionCode: "1B",
    progressState: "Practice",
    evidenceRequired: ["short-theory-response", "role-table-response"],
    nextAction: "Identify network components from role clues before progressing to digital-era concepts.",
    code: "Gate 01B.2",
    title: "Topic 2 Network Components Gate",
    description:
      "Topic 2 section 1B gate focused on network components, connection devices, and scenario role interpretation.",
    durationMinutes: 45,
    readingWindowMinutes: 8,
    target:
      "Stabilize recognition of servers, clients, NICs, switches, routers, access points, and modems from role clues.",
    rubricFocus: ["Accuracy", "Instruction Control", "Verification Discipline"],
    status: "locked",
    totalMarks: 35,
    mode: "theory",
    applicationLabel: "CBT component-role classification",
    examScopeLabel: "Topic 2 Section 1B",
    examLens:
      "Every item must be answered by identifying what the device does in the scenario before choosing the component name.",
    descriptors: [
      "Server: provides shared data, services, storage, or controlled access.",
      "Client/workstation: requests or uses network services.",
      "Switch/access point: connects devices inside the local network.",
      "Router/modem: links the local network to other networks or Internet access.",
    ],
    progressionSteps: [
      "Guided recovery: remove components that do not match the role clue.",
      "Supported application: choose the device or role that best matches the scenario action.",
      "Independent exam proof: write the component name with the scenario role that proves it.",
    ],
    studyGuideReference: [
      "Topic 2 Section 1B student CBT guide",
      "Topic 2 Section 1B lecturer script and leak identifier",
    ],
    masteryRole: "application_gate",
    requiresCompletionOf: ["gate-01b"],
    ...getAssessmentResourcePlan("gate-01b2"),
    extractedEvidenceIds: getAssessmentEvidencePlan("gate-01b2"),
    questions: [
      {
        id: "g1b2q1",
        prompt: "A computer stores shared files and controls user access for other computers. What is its role?",
        options: ["Server", "Client", "Switch", "Printer"],
        correctIndex: 0,
        leak: "THEORY_RECALL",
        rationale: "A server provides shared resources or services to other computers.",
        rubricCategory: "ACCURACY",
        marks: 5,
      },
      {
        id: "g1b2q2",
        prompt: "A learner's computer opens files from the shared network location. That computer is acting as a:",
        options: ["Router", "Client/workstation", "Modem", "Access point"],
        correctIndex: 1,
        leak: "THEORY_RECALL",
        rationale: "The client or workstation requests and uses network services.",
        rubricCategory: "ACCURACY",
        marks: 5,
      },
      {
        id: "g1b2q3",
        prompt: "Several wired computers in one lab need to connect to each other. Which device is the best match?",
        options: ["Switch", "Scanner", "Projector", "Speaker"],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "A switch connects multiple wired devices inside a local network.",
        rubricCategory: "MANIPULATION",
        marks: 5,
      },
      {
        id: "g1b2q4",
        prompt: "The local network must connect to another network or Internet path. Which device role is most likely?",
        options: ["Router", "Keyboard", "Monitor", "Spreadsheet"],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "A router forwards traffic between networks.",
        rubricCategory: "MANIPULATION",
        marks: 5,
      },
      {
        id: "g1b2q5",
        prompt: "A laptop connects to the school network wirelessly through a device in the classroom. That device is most likely a:",
        options: ["Wireless access point", "File extension", "Mail merge field", "Formula bar"],
        correctIndex: 0,
        leak: "THEORY_RECALL",
        rationale: "A wireless access point lets wireless devices join the local network.",
        rubricCategory: "ACCURACY",
        marks: 5,
      },
      {
        id: "g1b2q6",
        prompt: "Which answer method is strongest for component questions?",
        options: [
          "Name the component and link it to the role clue",
          "Write any device acronym",
          "Choose the newest-looking device",
          "Skip the reason if the option sounds familiar",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Component questions require role-based justification, not label-only recall.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 5,
      },
      {
        id: "g1b2q7",
        prompt: "If a learner confuses switch and router, what should be checked first?",
        options: [
          "Whether the clue says inside one network or between networks",
          "The colour of the device",
          "The brand name",
          "The position of the power cable",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Inside-network versus between-network clues separate switches from routers.",
        rubricCategory: "TIME_CONTROL",
        marks: 5,
      },
    ],
  },
  {
    id: "gate-01c",
    moduleId: "topic2-section2a",
    sectionCode: "2A",
    progressState: "Practice",
    evidenceRequired: ["short-theory-response", "trigger-table-response"],
    nextAction: "Identify digital-era e-concepts from scenarios and justify network enablement.",
    code: "Gate 01C",
    title: "Topic 2 Section 2A Digital Era Gate",
    description: "Challenge gate for e-concepts and digital-era scenario interpretation.",
    durationMinutes: 45,
    readingWindowMinutes: 8,
    target: "Stabilize identification of e-concepts and network-enabled digital-era reasoning.",
    rubricFocus: ["Accuracy", "Instruction Control", "Verification Discipline"],
    status: "locked",
    totalMarks: 30,
    requiresCompletionOf: ["gate-01b2"],
    questions: [
      {
        id: "g1cq1",
        prompt: "Which answer is strongest in a digital-era scenario question?",
        options: [
          "Only the e-concept name",
          "E-concept name plus what the network enables",
          "A random technology acronym",
          "No explanation if time is low",
        ],
        correctIndex: 1,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Marks require naming and justification.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 6,
      },
      {
        id: "g1cq2",
        prompt: "A service runs online via connected systems and user access over networks. This indicates:",
        options: ["Digital-era network service context", "Standalone local-only process", "No network dependency", "Print-only process"],
        correctIndex: 0,
        leak: "THEORY_RECALL",
        rationale: "Digital-era services are network-enabled and distributed.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "g1cq3",
        prompt: "What should be checked first before writing a scenario answer?",
        options: ["Coverage and function clues", "Keyboard theme", "File icon color", "Printer cable"],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Clue-first reading reduces classification errors.",
        rubricCategory: "TIME_CONTROL",
        marks: 8,
      },
      {
        id: "g1cq4",
        prompt: "Why do acronym-only answers lose marks in this section?",
        options: [
          "They omit scenario interpretation and reasoning",
          "They are too long",
          "They change network speed",
          "They remove formatting",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Assessment requires explanation, not label-only recall.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 8,
      },
    ],
  },
  {
    id: "gate-01d",
    moduleId: "topic2-section2b",
    sectionCode: "2B",
    progressState: "Practice",
    evidenceRequired: ["short-theory-response", "trigger-table-response"],
    nextAction: "Classify reasons for using networks from practical use-case scenarios.",
    code: "Gate 01D",
    title: "Topic 2 Section 2B Network Use Cases Gate",
    description: "Challenge gate for communication, sharing, centralization, and transfer use cases.",
    durationMinutes: 50,
    readingWindowMinutes: 8,
    target: "Improve use-case interpretation and correct reason classification under pressure.",
    rubricFocus: ["Accuracy", "Instruction Control", "Manipulation"],
    status: "locked",
    totalMarks: 40,
    requiresCompletionOf: ["gate-01c"],
    questions: [
      {
        id: "g1dq1",
        prompt: "A branch office accesses one central database. Best reason for networking?",
        options: ["Centralization/access to shared data", "No resource sharing", "Purely local storage", "No communication needed"],
        correctIndex: 0,
        leak: "THEORY_RECALL",
        rationale: "Centralized access is a core reason for network use.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "g1dq2",
        prompt: "Team members send updates instantly across departments. Main reason?",
        options: ["Communication and collaboration", "Device wallpaper sync", "Local printing only", "Offline-only workflow"],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Communication gains are primary in this scenario.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "g1dq3",
        prompt: "Users in multiple locations print to one network printer. This is mainly:",
        options: ["Resource sharing", "No shared resources", "No network use", "Data loss prevention only"],
        correctIndex: 0,
        leak: "THEORY_RECALL",
        rationale: "Shared hardware access is resource sharing.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "g1dq4",
        prompt: "What makes an answer exam-ready in this section?",
        options: [
          "Correct reason + scenario clue evidence",
          "Guessing common terms",
          "Only writing \"network\"",
          "Skipping the reason",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Use-case questions require explicit clue-based justification.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
    ],
  },
  {
    id: "gate-01e",
    moduleId: "topic2-section3",
    sectionCode: "3",
    progressState: "Ready for Mini-Exam",
    evidenceRequired: ["consolidation-attempt-proof"],
    nextAction: "Complete consolidation revision map and close weak topic links.",
    code: "Gate 01E",
    title: "Topic 2 Consolidation Revision Gate",
    description: "Consolidation gate aligned to section 3 revision map.",
    durationMinutes: 35,
    readingWindowMinutes: 6,
    target: "Connect Topic 2 sections into one consistent revision logic.",
    rubricFocus: ["Instruction Control", "Verification Discipline"],
    status: "locked",
    totalMarks: 25,
    requiresCompletionOf: ["gate-01d"],
    questions: [
      {
        id: "g1eq1",
        prompt: "Why is a revision map used before mastery testing?",
        options: [
          "To connect sections and identify weak links",
          "To skip difficult questions",
          "To avoid scenario reasoning",
          "To replace all challenge tests",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Revision maps force structured coverage and gap detection.",
        rubricCategory: "TIME_CONTROL",
        marks: 12,
      },
      {
        id: "g1eq2",
        prompt: "The best consolidation response includes:",
        options: [
          "Section links + reasoned topic transitions",
          "Unordered memorized terms only",
          "No examples",
          "Single-word answers",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Consolidation quality depends on connected reasoning.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 13,
      },
    ],
  },
  {
    id: "gate-01f",
    moduleId: "topic2-mastery",
    sectionCode: "Mastery",
    progressState: "Needs Review",
    evidenceRequired: ["consolidation-attempt-proof", "short-theory-response"],
    nextAction: "Complete Topic 2 mastery assessment using full clue-justification method.",
    code: "Gate 01F",
    title: "Topic 2 Mastery Assessment",
    description: "Topic 2 full mastery gate aligned to 150-mark assessment structure.",
    durationMinutes: 120,
    readingWindowMinutes: 15,
    target: "Demonstrate integrated Topic 2 mastery under exam conditions.",
    rubricFocus: ["Accuracy", "Instruction Control", "Time Control", "Verification Discipline"],
    status: "locked",
    totalMarks: 150,
    requiresCompletionOf: ["gate-01e"],
    questions: [
      {
        id: "g1fq1",
        prompt: "In mastery mode, what is the required answer discipline?",
        options: [
          "Classify clue, justify, and verify before final answer",
          "Acronym-only answers",
          "Guess and move on",
          "Write without reading the scenario",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Mastery requires full method discipline across all sections.",
        rubricCategory: "TIME_CONTROL",
        marks: 75,
      },
      {
        id: "g1fq2",
        prompt: "What is the strongest indicator of Topic 2 readiness?",
        options: [
          "Consistent clue-based reasoning across all sections",
          "Memorized definitions only",
          "Fast unanswered attempts",
          "Skipping consolidation",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Readiness is integrated performance, not isolated recall.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 75,
      },
    ],
  },
  {
    id: "gate-02",
    moduleId: "topic1-section3",
    sectionCode: "3",
    progressState: "Practice",
    evidenceRequired: ["file-management-screenshot", "final-folder-structure-proof"],
    nextAction: "Execute a strict file-control workflow and submit proof before release review.",
    code: "Gate 02",
    title: "File and Print Control Drill",
    description:
      "Lecturer-released file-management and print discipline gate built from repeated past-paper losses.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Remove avoidable losses from save, rename, file path control, and print setup.",
    rubricFocus: ["Accuracy", "Manipulation", "Instruction Control", "Verification Discipline"],
    status: "locked",
    totalMarks: 100,
    ...getAssessmentResourcePlan("gate-02"),
    extractedEvidenceIds: getAssessmentEvidencePlan("gate-02"),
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
    moduleId: "topic1-section4b",
    sectionCode: "4B",
    progressState: "Practice",
    evidenceRequired: ["layout-before-after-proof"],
    nextAction: "Complete one timed Word layout correction cycle and verify against instructions.",
    code: "Gate 03",
    title: "Word Structure Drill",
    description:
      "Timed Word correction block focused on layout, styles, headers, pictures, and output quality.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Expose layout sloppiness before the internal exam.",
    rubricFocus: ["Accuracy", "Manipulation", "Verification Discipline"],
    status: "locked",
    totalMarks: 100,
    ...getAssessmentResourcePlan("gate-03"),
    extractedEvidenceIds: getAssessmentEvidencePlan("gate-03"),
    mode: "practical",
    applicationLabel: "WORD_CORE",
    examScopeLabel: "Word practical",
    examLens:
      "This gate is now anchored to Word-layout source material and remediation labs already in the archive.",
    descriptors: [
      "styles, columns, tables, headers, footers, and page layout control",
      "mail-merge-aware output discipline where the practical wording demands it",
      "formatting methods must follow the correct command path rather than visual shortcuts",
    ],
    progressionSteps: [
      "Review the guide-backed concept first so the learner knows what the paper is actually testing.",
      "Run the linked Word labs until the layout method is stable without prompting.",
      "Only then move into the timed gate under fixed output checks.",
    ],
    studyGuideReference: [
      "Computer Practice Lecturer Guide De Villiers N5",
      "Computer Practice N5 Study Guide",
    ],
    questions: [
      {
        id: "g3q1",
        prompt:
          "A heading must appear automatically in a table of contents later in the document. Which method is correct?",
        options: [
          "Apply a heading style to the heading text",
          "Make the heading bold and larger manually",
          "Press Enter several times above the heading",
          "Insert the heading inside a text box",
        ],
        correctIndex: 0,
        leak: "WORD_LAYOUT",
        rationale: "Automatic document structures depend on styles, not manual appearance only.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "g3q2",
        prompt:
          "If a Word task requires the page to be split into two newspaper-style columns, where should the student begin?",
        options: ["Layout tab", "Review tab", "Mailings tab", "View tab"],
        correctIndex: 0,
        leak: "WORD_LAYOUT",
        rationale: "Columns are a page layout control and must be handled from the layout tools.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "g3q3",
        prompt:
          "The paper requires a table with exact row and column borders. Which action best protects the marks?",
        options: [
          "Insert a real Word table and format it properly",
          "Type text and separate it with spaces",
          "Use repeated tab presses until it looks aligned",
          "Paste a screenshot of a table",
        ],
        correctIndex: 0,
        leak: "WORD_LAYOUT",
        rationale: "Word practical marks reward the required structure, not visual approximation.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "g3q4",
        prompt:
          "A task says 'insert page numbers in the footer'. What is the strongest interpretation of that instruction?",
        options: [
          "The number must be placed in the footer area, not typed in the body",
          "The page number may be typed manually at the bottom",
          "The page number is optional if pages are in order",
          "The number belongs in the file name instead",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "The wording names both the action and the correct location for the output.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 8,
      },
      {
        id: "g3q5",
        prompt:
          "If a picture must remain aligned with surrounding text, which workflow is safest?",
        options: [
          "Insert the picture and check text wrapping and position before moving on",
          "Paste the picture repeatedly until it looks correct",
          "Ignore the picture because text carries the marks",
          "Resize it by dragging until it covers the page",
        ],
        correctIndex: 0,
        leak: "WORD_LAYOUT",
        rationale: "Image placement in Word affects layout marks and should be verified before continuing.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 8,
      },
      {
        id: "g3q6",
        prompt:
          "The document requires mailing labels from a data source. What is the essential merge sequence?",
        options: [
          "Connect data source, insert merge fields, preview, then complete the merge",
          "Type one label and duplicate it by copy and paste",
          "Insert WordArt before selecting recipients",
          "Print the blank labels first and fill them by hand",
        ],
        correctIndex: 0,
        leak: "MAIL_MERGE",
        rationale: "The mark-bearing merge method depends on the proper data-to-output sequence.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "g3q7",
        prompt:
          "A student finishes the document but has not checked margins, orientation, and page breaks. What is the best next step?",
        options: [
          "Verify layout and output before submission",
          "Submit immediately because content is already typed",
          "Delete the last page to save time",
          "Rename the file and skip the check",
        ],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale: "Word marks are lost easily through output errors even when the content is largely correct.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "g3q8",
        prompt:
          "Which method best avoids alignment errors in a form-like Word document?",
        options: [
          "Use tables, tab settings, or the correct layout tool",
          "Press the spacebar until the text looks lined up",
          "Insert blank lines everywhere",
          "Change the zoom percentage",
        ],
        correctIndex: 0,
        leak: "WORD_LAYOUT",
        rationale: "Manual spacing hides method weakness and often collapses under edits or printing.",
        rubricCategory: "MANIPULATION",
        marks: 8,
      },
      {
        id: "g3q9",
        prompt:
          "The paper says 'apply 1.5 line spacing to the body text only'. What must the learner control carefully?",
        options: [
          "Select the correct text range before changing spacing",
          "Change the whole document and hope it is accepted",
          "Use Enter after every line instead",
          "Insert a page break before the body text",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "The instruction limits the change to a specific part of the document.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 8,
      },
      {
        id: "g3q10",
        prompt:
          "What does strong time discipline look like in a Word practical gate?",
        options: [
          "Read, identify the feature, execute correctly, then verify the output",
          "Decorate the page first and fix structure later",
          "Print before checking layout",
          "Restart the document when one feature feels difficult",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "The Word block still rewards sequence discipline, not rushed cosmetic changes.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 20,
      },
    ],
  },
  {
    id: "gate-04",
    moduleId: "topic1-section6c",
    sectionCode: "6C",
    progressState: "Ready for Mini-Exam",
    evidenceRequired: ["function-audit-proof", "formula-check-notes"],
    nextAction: "Run formula-function checks with explicit reference validation before submission.",
    code: "Gate 04",
    title: "Excel Accuracy Drill",
    description:
      "Timed spreadsheet block focused on references, functions, formatting, sorting, and output control.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Expose formula leaks and weak verification habits.",
    rubricFocus: ["Accuracy", "Instruction Control", "Time Control"],
    status: "locked",
    totalMarks: 100,
    ...getAssessmentResourcePlan("gate-04"),
    extractedEvidenceIds: getAssessmentEvidencePlan("gate-04"),
    mode: "practical",
    applicationLabel: "EXCEL_CORE",
    examScopeLabel: "Spreadsheet practical",
    examLens:
      "This gate is sourced from spreadsheet guide material and function-auditor labs rather than generic formula drills.",
    descriptors: [
      "formula reading, function selection, and copy-safe references",
      "sorting, output control, and checking discipline before submission",
      "timed spreadsheet work that punishes wrong method choice, not only wrong output",
    ],
    progressionSteps: [
      "Use the linked spreadsheet labs to stabilise function choice and verification before timing begins.",
      "Rehearse reference logic and print/output steps on source-backed examples.",
      "Then run the gate as a timed accuracy and discipline check.",
    ],
    studyGuideReference: [
      "Computer Practice Lecturer Guide De Villiers N5",
      "Computer Practice N5 Study Guide",
    ],
    questions: [
      {
        id: "g4q1",
        prompt:
          "A cell must total the values from B2 to B9. Which formula shows the correct method?",
        options: ["=SUM(B2:B9)", "=B2+B9", "=TOTAL(B2-B9)", "=COUNT(B2:B9)"],
        correctIndex: 0,
        leak: "EXCEL_FUNCTIONS",
        rationale: "The instruction asks for the standard summation method, not a guess or partial addition.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "g4q2",
        prompt:
          "A copied formula must keep the VAT rate in cell F1 fixed. What should the learner use?",
        options: ["$F$1", "F:F", "F1:F10", "F$10"],
        correctIndex: 0,
        leak: "EXCEL_REFERENCING",
        rationale: "An absolute reference is needed so the formula does not drift when copied.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "g4q3",
        prompt:
          "The paper says 'count how many learners scored above 50'. Which function is most appropriate?",
        options: ["COUNTIF", "SUMIF", "AVERAGE", "ROUND"],
        correctIndex: 0,
        leak: "EXCEL_FUNCTIONS",
        rationale: "COUNTIF handles criteria-based counting rather than simple totals.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "g4q4",
        prompt:
          "A question says 'display the answer to 2 decimals'. Which statement is correct?",
        options: [
          "Formatting changes appearance; rounding changes the stored value",
          "Formatting and rounding always do exactly the same thing",
          "Only charts can display decimals",
          "Decimals are controlled from the Data tab",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Spreadsheet marks are lost when students confuse number formatting with real rounding.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 8,
      },
      {
        id: "g4q5",
        prompt:
          "Where should the learner go first to sort a selected table from highest to lowest?",
        options: ["Data tab", "Insert tab", "Review tab", "Home > Clipboard"],
        correctIndex: 0,
        leak: "SORT_FILTER",
        rationale: "Sorting and filtering actions belong to the Data tools.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "g4q6",
        prompt:
          "The worksheet must print on one page wide. Which setting best fits the task?",
        options: ["Scale to Fit width", "Freeze Panes", "Conditional Formatting", "Goal Seek"],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale: "Printing one page wide is an output-control task, not a data-analysis task.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 8,
      },
      {
        id: "g4q7",
        prompt:
          "If the wording says 'use IF to show Pass or Fail', what is the marking risk of typing the answers manually instead?",
        options: [
          "The learner can lose method marks because the required function was not used",
          "There is no risk if the final words look right",
          "Manual typing is faster and always preferred",
          "The sheet will automatically convert manual typing into IF",
        ],
        correctIndex: 0,
        leak: "EXCEL_FUNCTIONS",
        rationale: "The practical paper often rewards method as well as final output.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 10,
      },
      {
        id: "g4q8",
        prompt:
          "Before copying a formula down a column, what should the learner verify first?",
        options: [
          "Whether the references that must stay fixed are locked correctly",
          "Whether the sheet tab colour looks correct",
          "Whether the font is decorative enough",
          "Whether the workbook opens in full screen",
        ],
        correctIndex: 0,
        leak: "EXCEL_REFERENCING",
        rationale: "A quick reference check prevents cascaded formula failure later in the sheet.",
        rubricCategory: "TIME_CONTROL",
        marks: 10,
      },
      {
        id: "g4q9",
        prompt:
          "What is the best final check before locking a spreadsheet task?",
        options: [
          "Review formulas, ranges, formatting, and print preview",
          "Close the file immediately to avoid accidental changes",
          "Delete helper rows without checking output",
          "Re-enter every formula from memory",
        ],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale: "Spreadsheet marks leak through both formula errors and poor output verification.",
        rubricCategory: "TIME_CONTROL",
        marks: 8,
      },
      {
        id: "g4q10",
        prompt:
          "Which workflow best matches disciplined spreadsheet execution under time pressure?",
        options: [
          "Read the formula demand, build correctly, copy carefully, then verify the output",
          "Format the worksheet first and leave formulas for the end",
          "Guess a function and fix it after printing",
          "Skip preview because formulas matter more than output",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "The spreadsheet gate rewards controlled sequencing and verification, not panic formatting.",
        rubricCategory: "TIME_CONTROL",
        marks: 20,
      },
    ],
  },
  {
    id: "gate-05",
    moduleId: "topic1-section7a",
    sectionCode: "7A",
    progressState: "Needs Review",
    evidenceRequired: ["notebook-structure-proof"],
    nextAction: "Rebuild notebook workflow and demonstrate evidence capture consistency.",
    code: "Gate 05",
    title: "Notebook and Integration Control",
    description:
      "Default later-model paper block focused on notebook tasks and cross-application integration under exam pressure.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Mirror the current N5 paper structure where notebook and integration form the final practical block.",
    rubricFocus: ["Manipulation", "Instruction Control", "Verification Discipline", "Time Control"],
    status: "locked",
    totalMarks: 100,
    ...getAssessmentResourcePlan("gate-05"),
    extractedEvidenceIds: getAssessmentEvidencePlan("gate-05"),
    mode: "hybrid",
    applicationLabel: "NOTEBOOK_INTEGRATION",
    examScopeLabel: "Later-model practical",
    examLens:
      "The later-model N5 gate is tied to the paper-mirror analysis so notebook and integration are not treated as optional add-ons.",
    descriptors: [
      "notebook organisation and cross-task instruction linking",
      "integrated output checking and evidence movement between subtasks",
      "final verification before lock under the later paper model",
    ],
    progressionSteps: [
      "Confirm the target paper era from the mirror notes.",
      "Use the linked high-pressure spreadsheet/integration labs to expose transfer and checking mistakes.",
      "Run the hybrid gate only when the learner can sustain the sequence without collapse.",
    ],
    studyGuideReference: [
      "N4-N6 Computer Practice Syllabus",
      "N5 Past Paper Mirror",
    ],
    questions: [
      {
        id: "g5q1",
        prompt:
          "In the later N5 paper model, what does the notebook block mainly test?",
        options: [
          "Organisation, evidence capture, and task-linked note control",
          "Typing speed only",
          "Database relationships",
          "Hardware repairs",
        ],
        correctIndex: 0,
        leak: "NOTEBOOK_WORKFLOW",
        rationale: "The notebook block is about structured workflow and evidence handling, not free typing alone.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "g5q2",
        prompt:
          "A student completes one subtask correctly but saves the supporting file in the wrong folder. What kind of failure is this?",
        options: [
          "Integration control failure",
          "A harmless cosmetic issue",
          "A mail merge issue",
          "A chart-formatting issue",
        ],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "Integrated tasks depend on outputs being available in the correct place for the next step.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 10,
      },
      {
        id: "g5q3",
        prompt:
          "The task says to transfer evidence from one subtask into another. What protects the marks best?",
        options: [
          "Verify file names, paths, and the exact required output before moving on",
          "Rename everything at the end if there is time",
          "Paste random screenshots to show effort",
          "Ignore the evidence instruction if the main answer is correct",
        ],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "Integration marks depend on controlled transfer, not partial completion in isolation.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "g5q4",
        prompt:
          "Why is notebook work often dangerous for weak students under exam pressure?",
        options: [
          "Because organisation errors can cascade across later subtasks",
          "Because notebook tasks never carry marks",
          "Because Word automatically fixes notebook mistakes",
          "Because notebook tasks are only homework",
        ],
        correctIndex: 0,
        leak: "NOTEBOOK_WORKFLOW",
        rationale: "A weak notebook workflow can distort evidence, links, and later practical outputs.",
        rubricCategory: "TIME_CONTROL",
        marks: 8,
      },
      {
        id: "g5q5",
        prompt:
          "A paper requires an answer from one application to appear in another output. What is being tested most directly?",
        options: [
          "Cross-application integration",
          "Font decoration",
          "Password recovery",
          "Operating system wallpaper settings",
        ],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "The student must manage links between subtasks rather than treat each item as isolated.",
        rubricCategory: "MANIPULATION",
        marks: 8,
      },
      {
        id: "g5q6",
        prompt:
          "The best reason to pause and verify the final combined output before submission is that...",
        options: [
          "small transfer errors can destroy marks across multiple linked subtasks",
          "verification only matters in theory papers",
          "integration marks come from speed only",
          "the examiner will fix the missing files later",
        ],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "Integrated practical work often fails through unchecked missing pieces rather than lack of effort.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 8,
      },
      {
        id: "g5q7",
        prompt:
          "What does strong instruction control look like in a notebook-and-integration task?",
        options: [
          "Following the required sequence and naming every deliverable exactly as instructed",
          "Completing the easiest application first and guessing the rest",
          "Skipping labels and paths if the content seems correct",
          "Using personal folder names for convenience",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Later-model papers still punish naming and sequence errors heavily.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 10,
      },
      {
        id: "g5q8",
        prompt:
          "Which routine best fits the later-model N5 integration block?",
        options: [
          "Read the whole chain, complete each deliverable cleanly, verify transfers, then lock",
          "Finish one part and submit without checking linked outputs",
          "Use screenshots instead of required files whenever possible",
          "Treat notebook work as optional if spreadsheet marks are strong",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "The later-model structure rewards controlled chain execution rather than isolated speed.",
        rubricCategory: "TIME_CONTROL",
        marks: 12,
      },
      {
        id: "g5q9",
        prompt:
          "A learner forgets to include evidence requested in the practical instructions. Which leak code fits best?",
        options: [
          "INSTRUCTION_CONTROL",
          "EXCEL_FUNCTIONS",
          "SORT_FILTER",
          "MAIL_MERGE",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Evidence requirements are part of the instruction demand, not optional extras.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 10,
      },
      {
        id: "g5q10",
        prompt:
          "What is the strongest final habit for this gate before submission?",
        options: [
          "Open every linked deliverable and confirm the required files and outputs are present",
          "Assume autosave protected every step",
          "Rename the main file only and leave the rest unchecked",
          "Skip the final check to avoid losing time",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "A short integrated-output check protects marks more effectively than rushed submission.",
        rubricCategory: "TIME_CONTROL",
        marks: 14,
      },
    ],
  },
  {
    id: "gate-06",
    moduleId: "topic1-section7b",
    sectionCode: "7B",
    progressState: "Ready for Mini-Exam",
    evidenceRequired: ["integrated-notebook-proof"],
    nextAction: "Complete integrated notebook task without prompts and request lecturer release check.",
    code: "Gate 06",
    title: "Integrated Timed Paper",
    description:
      "Final pre-internal assessment paper mirror using the selected paper era rather than a generic mixed test.",
    durationMinutes: 50,
    readingWindowMinutes: 10,
    target: "Force exam-ready behaviour against the actual historical paper structure being targeted.",
    rubricFocus: ["Accuracy", "Manipulation", "Time Control"],
    status: "locked",
    totalMarks: 100,
    ...getAssessmentResourcePlan("gate-06"),
    extractedEvidenceIds: getAssessmentEvidencePlan("gate-06"),
    mode: "hybrid",
    applicationLabel: "TIMED_MOCK",
    examScopeLabel: "Paper mirror",
    examLens:
      "The final gate is intended to behave like a paper-backed mirror rather than a generic mixed quiz.",
    descriptors: [
      "full-rubric exposure with theory and practical pressure combined",
      "paper-era-sensitive sequencing where the target structure matters",
      "read-plan-execute-verify discipline carried across the full attempt",
    ],
    progressionSteps: [
      "Use the archive-backed source pack to brief the learner on what the full paper will demand.",
      "Assign the linked remediation assets first if the earlier gates still leak heavily.",
      "Only then release the final timed mirror.",
    ],
    studyGuideReference: [
      "N5 Past Paper Mirror",
      "N5 Student Exam Readiness Guide",
    ],
    questions: [
      {
        id: "g6q1",
        prompt:
          "Why must the learner know which N5 paper model is being targeted before the final mock begins?",
        options: [
          "Because the later model and legacy model do not structure marks exactly the same way",
          "Because the subject title changes each year",
          "Because the mock can ignore the paper structure entirely",
          "Because the rubric is replaced by attendance",
        ],
        correctIndex: 0,
        leak: "THEORY_RECALL",
        rationale: "The paper mirror matters because section balance and expectations changed across years.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "g6q2",
        prompt:
          "A learner starts the final mock by jumping into the hardest section without reading the full paper. What leak is most likely to follow?",
        options: [
          "Time discipline collapse",
          "Mail merge improvement",
          "Automatic print correction",
          "Better integration control",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Poor opening sequence often creates later panic and avoidable mark leakage.",
        rubricCategory: "TIME_CONTROL",
        marks: 10,
      },
      {
        id: "g6q3",
        prompt:
          "In a full mock, what is the value of securing the easy method marks early?",
        options: [
          "It reduces later collapse and protects the overall score before fatigue grows",
          "It is not useful because only the hardest marks count",
          "It replaces the need for verification",
          "It allows the learner to skip theory entirely",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Exam behaviour should protect easy marks before the paper becomes mentally noisy.",
        rubricCategory: "TIME_CONTROL",
        marks: 10,
      },
      {
        id: "g6q4",
        prompt:
          "If the learner finishes the Word section but has not checked the final print layout, what should happen next?",
        options: [
          "Verify the Word output before moving to the next section",
          "Ignore it because spreadsheet marks are larger",
          "Delete the footer to save time",
          "Restart the whole section immediately",
        ],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale: "A full mock still punishes careless output losses inside each section.",
        rubricCategory: "MANIPULATION",
        marks: 8,
      },
      {
        id: "g6q5",
        prompt:
          "What is the strongest approach to theory items inside a mixed N5 mock?",
        options: [
          "Answer in correct terminology and stay aligned to the command words",
          "Use one-word guesses if the concept feels familiar",
          "Skip all explanation and return only if time remains",
          "Write practical steps instead of the asked concept",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Theory marks depend on interpretation and exact response framing, not vague familiarity.",
        rubricCategory: "ACCURACY",
        marks: 8,
      },
      {
        id: "g6q6",
        prompt:
          "The mock includes linked practical subtasks. What habit best protects integration marks?",
        options: [
          "Check that each earlier output is available and usable by the later task",
          "Treat each task as isolated and hope the outputs match",
          "Rename files only after the paper ends",
          "Use personal shortcuts instead of required methods",
        ],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "Linked paper sections can fail through one missing file or unchecked transfer.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "g6q7",
        prompt:
          "Why should the learner still use the required tool or function in the full mock even under pressure?",
        options: [
          "Because method marks still matter, not only the final appearance",
          "Because the computer awards extra marks automatically",
          "Because alternative methods are always faster",
          "Because formatting replaces calculations",
        ],
        correctIndex: 0,
        leak: "EXCEL_FUNCTIONS",
        rationale: "The full mock should preserve exam method discipline instead of rewarding shortcuts.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "g6q8",
        prompt:
          "What does a strong end-of-paper verification routine include?",
        options: [
          "Check filenames, paths, formulas, layout, and all required outputs before final lock",
          "Only confirm the first section opened correctly",
          "Skip verification to protect the timer",
          "Delete scratch work without checking the results",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "A final mock should train the learner to protect marks through a disciplined closing routine.",
        rubricCategory: "TIME_CONTROL",
        marks: 12,
      },
      {
        id: "g6q9",
        prompt:
          "If the selected paper mirror is the later model, which block must not be forgotten?",
        options: [
          "Notebook and integration behaviour",
          "HTML and CSS coding",
          "Access relationship diagrams only",
          "Video editing",
        ],
        correctIndex: 0,
        leak: "NOTEBOOK_WORKFLOW",
        rationale: "The later N5 structure explicitly foregrounds notebook/integration as part of readiness.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "g6q10",
        prompt:
          "What is the real purpose of this final N5 gate?",
        options: [
          "To prove paper-ready behaviour under pressure, not just isolated topic recall",
          "To give the learner an easier alternative to the internal exam",
          "To replace all earlier remediation work",
          "To test only ribbon navigation one last time",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "The final gate is about sustained paper behaviour across the full rubric, not one isolated skill.",
        rubricCategory: "TIME_CONTROL",
        marks: 12,
      },
    ],
  },
];

export const n5Assessments: InterventionAssessment[] = [
  ...coreN5Assessments,
  ...buildNated5GateAssessments(nated5ReadyGates),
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
