export type Topic1ProgressState =
  | "Not Started"
  | "Learning"
  | "Practice"
  | "Ready for Mini-Exam"
  | "Needs Review";

export type Topic1LessonBlockType =
  | "heading"
  | "concept"
  | "triggerTable"
  | "guidedPractice"
  | "miniExam"
  | "cbtTip"
  | "quickCheck"
  | "evidenceTask";

export type Topic1Module = {
  moduleId: string;
  sectionCode: string;
  title: string;
  inWave1: boolean;
  sourceDocLabel: string;
  releaseScope: "wave1" | "wave2";
  nextAction: string;
  evidenceRequired: string[];
  blockTypes: Topic1LessonBlockType[];
};

export const topic1Modules: Topic1Module[] = [
  {
    moduleId: "topic1-section1",
    sectionCode: "1",
    title: "Computing Concepts and ICT Foundations",
    inWave1: true,
    sourceDocLabel: "Section 1",
    releaseScope: "wave1",
    nextAction: "Complete one concept drill and one terminology quick check.",
    evidenceRequired: ["short-theory-response"],
    blockTypes: ["heading", "concept", "quickCheck", "miniExam", "cbtTip"],
  },
  {
    moduleId: "topic1-section2",
    sectionCode: "2",
    title: "Systems Technologies",
    inWave1: true,
    sourceDocLabel: "Section 2",
    releaseScope: "wave1",
    nextAction: "Map hardware/software roles with one trigger-to-tool explanation.",
    evidenceRequired: ["trigger-table-response"],
    blockTypes: ["heading", "concept", "triggerTable", "quickCheck", "miniExam"],
  },
  {
    moduleId: "topic1-section3",
    sectionCode: "3",
    title: "Operating System and File Management",
    inWave1: true,
    sourceDocLabel: "Section 3",
    releaseScope: "wave1",
    nextAction: "Execute rename/move/copy workflow and verify final folder state.",
    evidenceRequired: ["file-management-screenshot", "final-folder-structure-proof"],
    blockTypes: ["heading", "concept", "guidedPractice", "evidenceTask", "miniExam"],
  },
  {
    moduleId: "topic1-section4a",
    sectionCode: "4A",
    title: "Word Processing Foundations",
    inWave1: true,
    sourceDocLabel: "Section 4",
    releaseScope: "wave1",
    nextAction: "Apply one clean setup workflow (layout, margins, headings) before formatting.",
    evidenceRequired: ["word-foundation-output"],
    blockTypes: ["heading", "concept", "guidedPractice", "quickCheck", "miniExam"],
  },
  {
    moduleId: "topic1-section4b",
    sectionCode: "4B",
    title: "Word Formatting and Page Layout",
    inWave1: true,
    sourceDocLabel: "Section 4",
    releaseScope: "wave1",
    nextAction: "Finish one timed layout correction cycle and self-verify output.",
    evidenceRequired: ["layout-before-after-proof"],
    blockTypes: ["heading", "triggerTable", "guidedPractice", "evidenceTask", "miniExam"],
  },
  {
    moduleId: "topic1-section4c",
    sectionCode: "4C",
    title: "Word Objects and Professional Controls",
    inWave1: true,
    sourceDocLabel: "Section 4",
    releaseScope: "wave1",
    nextAction: "Insert and align objects with caption/positioning controls.",
    evidenceRequired: ["objects-positioning-proof"],
    blockTypes: ["heading", "concept", "guidedPractice", "evidenceTask", "quickCheck"],
  },
  {
    moduleId: "topic1-section6a",
    sectionCode: "6A",
    title: "Spreadsheet Foundations",
    inWave1: true,
    sourceDocLabel: "Section 6",
    releaseScope: "wave1",
    nextAction: "Stabilize references and basic formulas before speed drills.",
    evidenceRequired: ["formula-view-screenshot"],
    blockTypes: ["heading", "concept", "guidedPractice", "quickCheck", "miniExam"],
  },
  {
    moduleId: "topic1-section6b",
    sectionCode: "6B",
    title: "Spreadsheet Editing and Formatting",
    inWave1: true,
    sourceDocLabel: "Section 6",
    releaseScope: "wave1",
    nextAction: "Run one formatting pass and one validation pass before submission.",
    evidenceRequired: ["spreadsheet-format-output"],
    blockTypes: ["heading", "triggerTable", "guidedPractice", "evidenceTask", "miniExam"],
  },
  {
    moduleId: "topic1-section6c",
    sectionCode: "6C",
    title: "Spreadsheet Formulas and Functions",
    inWave1: true,
    sourceDocLabel: "Section 6",
    releaseScope: "wave1",
    nextAction: "Complete a function-choice drill and justify each formula selection.",
    evidenceRequired: ["function-audit-proof", "formula-check-notes"],
    blockTypes: ["heading", "concept", "guidedPractice", "quickCheck", "miniExam"],
  },
  {
    moduleId: "topic1-section7a",
    sectionCode: "7A",
    title: "Notebook / OneNote File Workflow",
    inWave1: true,
    sourceDocLabel: "Section 7",
    releaseScope: "wave1",
    nextAction: "Build notebook structure and attach evidence in a clean hierarchy.",
    evidenceRequired: ["notebook-structure-proof"],
    blockTypes: ["heading", "concept", "guidedPractice", "evidenceTask", "miniExam"],
  },
  {
    moduleId: "topic1-section7b",
    sectionCode: "7B",
    title: "Notebook Worked Integration",
    inWave1: true,
    sourceDocLabel: "Section 7",
    releaseScope: "wave1",
    nextAction: "Repeat integration flow with no prompts and submit final proof.",
    evidenceRequired: ["integrated-notebook-proof"],
    blockTypes: ["heading", "guidedPractice", "evidenceTask", "quickCheck", "miniExam"],
  },
  {
    moduleId: "topic1-section8",
    sectionCode: "8",
    title: "Topic 1 Consolidation and Revision",
    inWave1: false,
    sourceDocLabel: "Section 8",
    releaseScope: "wave2",
    nextAction: "Run full mixed consolidation and lecturer review cycle.",
    evidenceRequired: ["consolidation-attempt-proof"],
    blockTypes: ["heading", "miniExam", "cbtTip", "quickCheck", "evidenceTask"],
  },
];

export function getTopic1Modules(scope: "wave1" | "all" = "wave1") {
  if (scope === "all") {
    return topic1Modules;
  }
  return topic1Modules.filter((module) => module.inWave1);
}

export function getTopic1ModuleBySectionCode(sectionCode: string) {
  return topic1Modules.find(
    (module) => module.sectionCode.toUpperCase() === sectionCode.toUpperCase()
  );
}
