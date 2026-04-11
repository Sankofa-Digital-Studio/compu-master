import type { InterventionAssessment } from "@/lib/n5Intervention";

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
      "Teacher-released practical gate for advanced word processing and spreadsheet logic.",
    durationMinutes: 55,
    readingWindowMinutes: 10,
    target: "Reduce advanced method errors before internal assessment practical blocks.",
    rubricFocus: ["Accuracy", "Manipulation", "Verification Discipline"],
    status: "locked",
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
  },
];
