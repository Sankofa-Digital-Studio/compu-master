import type { InterventionAssessment } from "@/lib/n5Intervention";
import type { InterventionQuestion } from "@/lib/n5Intervention";
import { getAssessmentResourcePlan } from "@/lib/contentRegistry";
import { getAssessmentEvidencePlan } from "@/lib/contentRegistry";
import { nated6ReadyGates, type Nated6Gate } from "@/lib/nated6GateLibrary";
import type { LeakCode } from "@/lib/interventionAttempt";
import type { RubricCategoryCode } from "@/lib/interventionAttempt";

const validN6LeakCodes = new Set<LeakCode>([
  "EXCEL_FUNCTIONS",
  "THEORY_EXPLANATION",
  "INSTRUCTION_CONTROL",
  "COMMUNICATION_THEORY",
  "TIME_DISCIPLINE",
  "INTEGRATION_CONTROL",
  "SCREENSHOT_EVIDENCE",
]);

function asN6LeakCode(value: string): LeakCode {
  return validN6LeakCodes.has(value as LeakCode) ? (value as LeakCode) : "INSTRUCTION_CONTROL";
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

function buildDistractors(correct: string, gate: Nated6Gate) {
  return [
    correct,
    "Answer from memory and skip the N6 source pack evidence.",
    `Use an unrelated ${gate.moduleTitle} keyword without scenario or command reasoning.`,
    "Move to the next module before lecturer review and evidence correction.",
  ];
}

function distributeMarks(questionCount: number, index: number) {
  const base = Math.floor(100 / questionCount);
  const remainder = 100 - base * questionCount;
  return base + (index < remainder ? 1 : 0);
}

function buildSourceCueQuestion(gate: Nated6Gate, cue: string, index: number): InterventionQuestion {
  const gateLeak = asN6LeakCode(gate.leakCode);
  return {
    id: `${gate.id}-q${index + 1}`,
    prompt: `Which DOCX-derived source clue belongs in ${gate.learnerTitle}?`,
    options: buildDistractors(cue, gate),
    correctIndex: 0,
    leak: gateLeak,
    rationale: `This question is drawn from the N6 source pack cue: ${cue}`,
    rubricCategory: "INSTRUCTION_CONTROL",
    marks: 1,
  };
}

function buildNated6QuestionBank(gate: Nated6Gate): InterventionQuestion[] {
  const gateLeak = asN6LeakCode(gate.leakCode);
  const sourceCues = uniqueGateItems(
    [
      ...gate.primarySnippet,
      gate.integrationFocus,
      gate.learnerTask,
      gate.lecturerAssessment,
      ...gate.primarySources.map((source) => `Primary source: ${source.label}`),
      ...gate.assessmentSources.map((source) => `Assessment source: ${source.label}`),
      ...gate.excellenceLayer,
    ],
    16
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
      prompt: "Which progression step is part of this N6 CBT path?",
      options: buildDistractors(cue, gate),
      correctIndex: 0,
      leak: index === 0 ? "TIME_DISCIPLINE" : gateLeak,
      rationale: "The N6 source-led flow must move from Guided recovery to Supported application to Independent exam proof before release.",
      rubricCategory: "TIME_CONTROL" as RubricCategoryCode,
      marks: 1,
    })),
    {
      id: `${gate.id}-leak-q1`,
      prompt: "Which leak identifier should the lecturer use if this N6 gate fails?",
      options: [
        gate.leakCode,
        "NO_LEAK_RECORDED",
        "ATTENDANCE_ONLY",
        "UNRELATED_MODULE",
      ],
      correctIndex: 0,
      leak: gateLeak,
      rationale: `This source-led gate is mapped to ${gate.leakCode}.`,
      rubricCategory: "ACCURACY",
      marks: 1,
    },
    {
      id: `${gate.id}-explanation-q1`,
      prompt: "What is the strongest learner explanation style for this N6 source-led gate?",
      options: [
        "Name the command or concept, connect it to the scenario clue, and explain why the evidence proves it.",
        "Write only the final answer word.",
        "Describe a different module that feels easier.",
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

function buildNated6GateAssessments(gates: Nated6Gate[]): InterventionAssessment[] {
  return gates.map((gate, index) => {
    const previousGate = index > 0 ? gates[index - 1].id : "n6-gate-04";
    const gateLeak = asN6LeakCode(gate.leakCode);

    return {
      id: gate.id,
      moduleId: gate.moduleId,
      sectionCode: gate.moduleTitle,
      progressState: "Practice",
      evidenceRequired: gate.evidence,
      nextAction:
        gate.progression[2] ??
        "Complete source-backed evidence, then request lecturer release review.",
      code: gate.gateLabel,
      title: gate.learnerTitle,
      description: gate.learnerTask,
      durationMinutes: 45,
      readingWindowMinutes: 8,
      target: gate.integrationFocus,
      rubricFocus: [
        "Source evidence",
        "CBT progression",
        "Lecturer-markable explanation",
        gateLeak.replaceAll("_", " "),
      ],
      status: "locked",
      totalMarks: 100,
      mode: gate.id.includes("module2") || gate.id.includes("module4") ? "hybrid" : "theory",
      applicationLabel: "NATED_6_SOURCE_LED",
      examScopeLabel: `${gate.moduleTitle} source-led gate`,
      examLens:
        "This live gate is a module-level diagnostic sample from the Nated_6 source pack, not proof that the whole module is complete. Broad DOCX and paper coverage is handled through the source-led module sequence, exam-pattern sources, and lecturer evidence.",
      descriptors: [
        gate.integrationFocus,
        gate.lecturerAssessment,
        "Online question count checks the rendered gate only; source coverage remains tied to the full module pack, recent N6 paper patterns, and lecturer evidence.",
        `Leak identifier: ${gate.leakCode}`,
      ],
      progressionSteps: gate.progression,
      studyGuideReference: [
        "Nated 6 source-led learner gates",
        "Nated 6 lecturer gate pack",
        ...gate.primarySources.map((source) => source.label),
      ],
      masteryRole: "application_gate",
      requiresCompletionOf: [previousGate],
      ...getAssessmentResourcePlan(gate.id),
      extractedEvidenceIds: getAssessmentEvidencePlan(gate.id),
      questions: buildNated6QuestionBank(gate),
    };
  });
}

export const n6Assessments: InterventionAssessment[] = [
  {
    id: "n6-gate-01",
    code: "N6 Gate 01",
    title: "Theory and Communication Control",
    description:
      "Opening N6 gate focused on higher-theory load, communication technologies, and instruction control before advanced practical work.",
    durationMinutes: 55,
    readingWindowMinutes: 10,
    target:
      "Stabilise theory recall, communication technology vocabulary, and exam discipline before advanced N6 blocks.",
    rubricFocus: ["Accuracy", "Instruction Control", "Time Control"],
    status: "available",
    totalMarks: 100,
    ...getAssessmentResourcePlan("n6-gate-01"),
    extractedEvidenceIds: getAssessmentEvidencePlan("n6-gate-01"),
    questions: [
      {
        id: "n6q1",
        prompt:
          "Which platform is most strongly associated with the later N6 notebook workflow emphasis?",
        options: ["OneNote", "Paint", "Calculator", "Snipping Tool"],
        correctIndex: 0,
        leak: "NOTEBOOK_WORKFLOW",
        rationale: "N6 later-paper planning places clear emphasis on notebook competence.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "n6q2",
        prompt:
          "A question asks about synchronous online communication between participants in real time. Which term fits best?",
        options: ["Asynchronous archive", "Real-time communication", "File compression", "Peripheral setup"],
        correctIndex: 1,
        leak: "COMMUNICATION_THEORY",
        rationale: "Synchronous tools operate live in the same session.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "n6q3",
        prompt:
          "When a task asks for collaborative cloud note sharing, what must the student verify first?",
        options: ["Share permissions", "Desktop wallpaper", "USB drive label", "Printer queue"],
        correctIndex: 0,
        leak: "CLOUD_COLLAB",
        rationale: "Cloud collaboration fails immediately when access rights are wrong.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "n6q4",
        prompt:
          "Which sequence best matches the required intervention discipline for a timed N6 task?",
        options: [
          "Read, plan, execute, verify",
          "Guess, type, print, retry",
          "Open, decorate, submit, explain",
          "Copy, paste, save, exit",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "The intervention engine keeps the same fixed sequence across streams.",
        rubricCategory: "TIME_CONTROL",
        marks: 10,
      },
    ],
  },
  {
    id: "n6-gate-02",
    code: "N6 Gate 02",
    title: "Advanced Word and Spreadsheet Control",
    description:
      "Lecturer-released practical gate for advanced word processing and spreadsheet logic.",
    durationMinutes: 55,
    readingWindowMinutes: 10,
    target: "Reduce advanced method errors before internal assessment practical blocks.",
    rubricFocus: ["Accuracy", "Manipulation", "Verification Discipline"],
    status: "locked",
    totalMarks: 100,
    ...getAssessmentResourcePlan("n6-gate-02"),
    extractedEvidenceIds: getAssessmentEvidencePlan("n6-gate-02"),
    mode: "practical",
    applicationLabel: "ADVANCED_PRACTICAL",
    examScopeLabel: "N6 practical",
    examLens:
      "This gate is backed by current N6 paper evidence and reinforced through archive labs for Word/spreadsheet correction.",
    descriptors: [
      "advanced word processing and structured layout control",
      "spreadsheet logic, charting, and output verification under exam instructions",
      "higher-level practical communication through correct method and output quality",
    ],
    progressionSteps: [
      "Brief from the N6 guide and recent paper before opening the timed task.",
      "Use the linked labs to correct Word/spreadsheet leaks in isolation.",
      "Then run the practical gate under N6 timing and verification standards.",
    ],
    studyGuideReference: [
      "Computer Practice N6 Guide",
      "N4-N6 Computer Practice Syllabus",
    ],
    questions: [
      {
        id: "n6g2q1",
        prompt:
          "In an advanced N6 Word task, what is the strongest reason to prefer the correct layout tool over manual spacing?",
        options: [
          "Because the paper rewards controlled method and stable output, not visual guesswork",
          "Because manual spacing always creates automatic styles",
          "Because the examiner ignores layout method",
          "Because spacing makes print settings irrelevant",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "N6 practical work still punishes method weakness even when the page looks acceptable at first glance.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "n6g2q2",
        prompt:
          "A spreadsheet task requires a chart that stays readable in print. What should the learner verify?",
        options: [
          "Titles, labels, and output layout before final lock",
          "Only the chart colour theme",
          "Whether the workbook name is short",
          "Whether the chart was moved with the mouse",
        ],
        correctIndex: 0,
        leak: "SCREENSHOT_EVIDENCE",
        rationale: "Chart and output readability are mark-bearing presentation controls in higher practical work.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "n6g2q3",
        prompt:
          "If a learner uses the wrong formula family for a spreadsheet requirement, what is the dominant leak?",
        options: [
          "DATABASE_LOGIC",
          "EXCEL_FUNCTIONS",
          "HTML_SYNTAX",
          "NOTEBOOK_WORKFLOW",
        ],
        correctIndex: 1,
        leak: "EXCEL_FUNCTIONS",
        rationale: "The core failure is still choosing the wrong spreadsheet method for the wording.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "n6g2q4",
        prompt:
          "Why is print/output checking more important in advanced practical work than students often assume?",
        options: [
          "Because layout, chart, and structure marks can still be lost after the main content is finished",
          "Because print settings replace formula checking",
          "Because output no longer matters at N6",
          "Because practical papers are theory-only",
        ],
        correctIndex: 0,
        leak: "PRINT_OUTPUT",
        rationale: "Advanced practical marks still depend on the final output behaving correctly.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "n6g2q5",
        prompt:
          "A task asks for non-contiguous selection before charting. What is being tested most directly?",
        options: [
          "Controlled spreadsheet manipulation",
          "Internet speed",
          "Database validation",
          "File compression",
        ],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "N6 practical work often checks whether learners can manipulate data structures deliberately.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "n6g2q6",
        prompt:
          "Which habit best fits N6 practical timing discipline?",
        options: [
          "Read the demand, execute the correct method, then verify before moving on",
          "Start with formatting and recover the method later",
          "Print first and edit afterwards",
          "Skip any unfamiliar command and hope it is not critical",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Advanced practical pressure still rewards disciplined sequencing more than speed alone.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 20,
      },
      {
        id: "n6g2q7",
        prompt:
          "What is the safest response when an N6 practical instruction is very specific about format and placement?",
        options: [
          "Follow the wording exactly and verify the output against it",
          "Choose a cleaner alternative layout",
          "Ignore the placement if the content is right",
          "Use a screenshot instead of the required live object",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Specific wording defines the mark-bearing deliverable and should not be creatively reinterpreted.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "n6g2q8",
        prompt:
          "What is the strongest reason to use the linked labs before this gate if the learner is unstable?",
        options: [
          "They isolate method leaks before full practical timing amplifies them",
          "They replace the need for any timed gate",
          "They remove the need for lecturer review",
          "They only exist for decoration",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "Isolated correction is more efficient than letting full practical timing hide the real weakness.",
        rubricCategory: "MANIPULATION",
        marks: 20,
      },
    ],
  },
  {
    id: "n6-gate-03",
    code: "N6 Gate 03",
    title: "Notebook and Cloud Integration",
    description:
      "N6-specific gate covering notebook workflow, cloud collaboration, and evidence discipline.",
    durationMinutes: 55,
    readingWindowMinutes: 10,
    target: "Expose notebook and cloud workflow leaks before they cascade into the practical paper.",
    rubricFocus: ["Manipulation", "Instruction Control", "Verification Discipline"],
    status: "locked",
    totalMarks: 100,
    ...getAssessmentResourcePlan("n6-gate-03"),
    extractedEvidenceIds: getAssessmentEvidencePlan("n6-gate-03"),
    mode: "hybrid",
    applicationLabel: "NOTEBOOK_CLOUD",
    examScopeLabel: "Workflow practical",
    examLens:
      "Notebook and cloud workflow are tied to current N6 paper/memo sources and supported by archive self-grading material.",
    descriptors: [
      "notebook workflow, cloud sharing, and permission control",
      "instruction reading linked to evidence and communication output",
      "workflow stability before quality and speed are trusted",
    ],
    progressionSteps: [
      "Use the N6 theory/self-grading resources to stabilise the workflow vocabulary first.",
      "Rehearse permissions, communication, and note-capture discipline against the source pack.",
      "Only then open the timed gate.",
    ],
    studyGuideReference: [
      "Computer Practice N6 Guide",
      "N6 Computer Practice November 2023 Memorandum",
    ],
    questions: [
      {
        id: "n6g3q1",
        prompt:
          "If a cloud notebook must be shared with a class partner, what should be checked first?",
        options: ["Permissions and access rights", "Page colour", "Printer driver", "Desktop icons"],
        correctIndex: 0,
        leak: "CLOUD_COLLAB",
        rationale: "The workflow fails immediately if the sharing permissions are wrong.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 10,
      },
      {
        id: "n6g3q2",
        prompt:
          "Why is notebook organisation a mark-bearing issue in N6 rather than a personal preference?",
        options: [
          "Because evidence, sequence, and retrievability affect later tasks and lecturer judgement",
          "Because notebook work never connects to the paper",
          "Because neatness only matters for attendance",
          "Because notebook tools replace all theory",
        ],
        correctIndex: 0,
        leak: "NOTEBOOK_WORKFLOW",
        rationale: "The notebook workflow is part of controlled task execution, not just visual tidiness.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "n6g3q3",
        prompt:
          "A learner takes screenshots but names them carelessly and cannot identify the right one later. Which leak is closest?",
        options: [
          "SCREENSHOT_EVIDENCE",
          "MAIL_MERGE",
          "HTML_SYNTAX",
          "RIBBON_NAV",
        ],
        correctIndex: 0,
        leak: "SCREENSHOT_EVIDENCE",
        rationale: "Evidence capture is not complete if the learner cannot control and reuse the evidence properly.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 10,
      },
      {
        id: "n6g3q4",
        prompt:
          "What is the practical difference between synchronous and asynchronous communication in workflow tasks?",
        options: [
          "Synchronous happens in real time; asynchronous allows delayed response",
          "Synchronous is always offline; asynchronous is always face-to-face",
          "They are identical terms",
          "Only asynchronous needs internet access",
        ],
        correctIndex: 0,
        leak: "COMMUNICATION_THEORY",
        rationale: "N6 communication theory should support correct platform and workflow decisions.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "n6g3q5",
        prompt:
          "The task asks the learner to capture, store, and reuse evidence across subtasks. What is being tested most directly?",
        options: [
          "Workflow integration control",
          "Only typing speed",
          "Only theory recall",
          "Only print orientation",
        ],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "Evidence handling becomes part of the wider integration workflow in N6.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "n6g3q6",
        prompt:
          "Why is lecturer-backed self-grading useful before this gate?",
        options: [
          "It surfaces communication and notebook misunderstandings before timed pressure hides them",
          "It removes the need for any later assessment",
          "It is only for CAT students",
          "It tests hardware assembly",
        ],
        correctIndex: 0,
        leak: "THEORY_EXPLANATION",
        rationale: "Self-grading theory work is useful because it exposes weak explanation before full workflow tasks begin.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 15,
      },
      {
        id: "n6g3q7",
        prompt:
          "What does strong instruction control look like in a notebook-and-cloud task?",
        options: [
          "Naming, sharing, sequencing, and storing outputs exactly as required",
          "Creating any notebook structure that feels convenient",
          "Skipping evidence if the notes look complete",
          "Sending screenshots only after the task closes",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "Workflow tasks still carry exact deliverable requirements that must be followed.",
        rubricCategory: "INSTRUCTION_CONTROL",
        marks: 15,
      },
      {
        id: "n6g3q8",
        prompt:
          "Which sequence best protects marks in this N6 workflow gate?",
        options: [
          "Read the whole task, set up the notebook/share path, capture evidence, verify outputs, then submit",
          "Capture evidence first and work out the instructions later",
          "Finish one screen quickly and hope the rest links automatically",
          "Skip verification because notebook tasks are low risk",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "This gate is still vulnerable to rushed sequencing and unchecked workflow assumptions.",
        rubricCategory: "VERIFICATION_DISCIPLINE",
        marks: 20,
      },
    ],
  },
  {
    id: "n6-gate-04",
    code: "N6 Gate 04",
    title: "Full N6 Timed Mock",
    description:
      "Integrated N6 paper mirror using the higher-theory and advanced practical structure.",
    durationMinutes: 55,
    readingWindowMinutes: 10,
    target: "Confirm readiness against the current N6 paper structure under time pressure.",
    rubricFocus: ["Accuracy", "Manipulation", "Time Control"],
    status: "locked",
    totalMarks: 100,
    ...getAssessmentResourcePlan("n6-gate-04"),
    extractedEvidenceIds: getAssessmentEvidencePlan("n6-gate-04"),
    mode: "hybrid",
    applicationLabel: "TIMED_MOCK",
    examScopeLabel: "N6 paper mirror",
    examLens:
      "The final N6 mock is now tied to recent papers and memoranda so the timed mirror is evidence-backed.",
    descriptors: [
      "cross-year N6 paper pressure using recent paper and memo evidence",
      "advanced theory-plus-practical discipline under one locked attempt",
      "marking logic informed by recent memoranda instead of generic scoring only",
    ],
    progressionSteps: [
      "Compare the recent paper set before selecting the final mock target.",
      "Use the remediation pack to close theory and spreadsheet leaks that would distort the mock result.",
      "Release the full timed mock only when the earlier gates no longer show unstable control.",
    ],
    studyGuideReference: [
      "N6 Computer Practice November 2023 Paper",
      "N6 Computer Practice November 2023 Memorandum",
    ],
    questions: [
      {
        id: "n6g4q1",
        prompt:
          "Why is a recent paper-and-memo pair the strongest base for the final N6 mock?",
        options: [
          "Because it anchors the mock to real current structure, timing, and marking expectations",
          "Because older papers are always useless",
          "Because memoranda remove the need for questions",
          "Because paper structure never changes",
        ],
        correctIndex: 0,
        leak: "THEORY_EXPLANATION",
        rationale: "Recent papers and memos make the mock defensible against actual examination conditions.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "n6g4q2",
        prompt:
          "A learner reaches the final mock with unstable notebook workflow. What is the strongest intervention decision?",
        options: [
          "Use the remediation pack first so the mock result reflects readiness rather than chaos",
          "Ignore the weakness because the mock will fix it",
          "Skip notebook-linked sections entirely",
          "Replace the mock with attendance marks",
        ],
        correctIndex: 0,
        leak: "NOTEBOOK_WORKFLOW",
        rationale: "The final mock should confirm readiness, not simply expose unresolved foundational instability again.",
        rubricCategory: "TIME_CONTROL",
        marks: 10,
      },
      {
        id: "n6g4q3",
        prompt:
          "In a full N6 mock, why are explanation quality and terminology still important?",
        options: [
          "Because higher-level theory and communication marks depend on precise written meaning",
          "Because practical papers no longer require accuracy",
          "Because one-word answers always earn full marks",
          "Because terminology only matters in CAT",
        ],
        correctIndex: 0,
        leak: "THEORY_EXPLANATION",
        rationale: "N6 paper readiness includes being able to explain technical meaning clearly under pressure.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "n6g4q4",
        prompt:
          "What is the biggest danger of treating the full mock as just another casual practice drill?",
        options: [
          "The learner fails to rehearse real timing, sequencing, and verification behaviour",
          "The score automatically increases",
          "The paper becomes easier",
          "The memo no longer applies",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "The full mock is valuable because it trains the paper behaviour, not just topic recall.",
        rubricCategory: "TIME_CONTROL",
        marks: 10,
      },
      {
        id: "n6g4q5",
        prompt:
          "If a learner produces the right-looking output through the wrong method in the mock, what remains true?",
        options: [
          "Method weakness still matters because the exam rewards controlled execution",
          "The method never matters if the result looks right",
          "Wrong method improves the rubric score",
          "Memoranda check appearance only",
        ],
        correctIndex: 0,
        leak: "INSTRUCTION_CONTROL",
        rationale: "A paper-backed mock should still reflect method-sensitive marking logic.",
        rubricCategory: "MANIPULATION",
        marks: 10,
      },
      {
        id: "n6g4q6",
        prompt:
          "What is the strongest reason to compare more than one recent N6 paper before final release?",
        options: [
          "It reduces the risk of building the mock around one misleading assumption about emphasis",
          "It guarantees the learner will pass",
          "It removes the need for a rubric",
          "It is only useful for admin reporting",
        ],
        correctIndex: 0,
        leak: "COMMUNICATION_THEORY",
        rationale: "Cross-year comparison helps defend the final mock against narrow overfitting.",
        rubricCategory: "ACCURACY",
        marks: 10,
      },
      {
        id: "n6g4q7",
        prompt:
          "A learner finishes the mock but has not checked file links, evidence, and final outputs. What should happen?",
        options: [
          "Run the full verification routine before lock because integration failures can still destroy marks",
          "Submit immediately because time is more important than correctness",
          "Delete the evidence files to simplify the folder",
          "Assume the examiner can reconstruct the missing outputs",
        ],
        correctIndex: 0,
        leak: "INTEGRATION_CONTROL",
        rationale: "Higher-level practical papers still collapse through unchecked final-output failures.",
        rubricCategory: "MANIPULATION",
        marks: 15,
      },
      {
        id: "n6g4q8",
        prompt:
          "What is the real goal of the final N6 timed mock in this system?",
        options: [
          "To prove sustained paper-ready behaviour across theory, workflow, and practical control",
          "To replace lecturer review completely",
          "To give learners a break from real standards",
          "To test only one isolated application command",
        ],
        correctIndex: 0,
        leak: "TIME_DISCIPLINE",
        rationale: "The mock is meant to validate whole-paper readiness, not one narrow skill.",
        rubricCategory: "TIME_CONTROL",
        marks: 25,
      },
    ],
  },
  ...buildNated6GateAssessments(nated6ReadyGates),
];
