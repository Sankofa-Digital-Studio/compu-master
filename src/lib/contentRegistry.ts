import type { SubjectCode } from "@/lib/interventionAttempt";

export type ContentAssetKind =
  | "lab"
  | "past_paper"
  | "memo"
  | "guide"
  | "syllabus"
  | "framework";

export type ContentAssetFormat = "html" | "pdf" | "docx" | "pptx" | "md";

export type ContentAsset = {
  id: string;
  title: string;
  shortLabel: string;
  subjectCodes: SubjectCode[];
  kind: ContentAssetKind;
  format: ContentAssetFormat;
  relativePath: string;
  description: string;
  competencies: string[];
  paperTags: string[];
  recommendedUse: Array<"recovery" | "gate" | "mock" | "teacher_reference">;
};

export type AssessmentResourcePlan = {
  sourceAssetIds: string[];
  remediationAssetIds: string[];
  sourceRationale: string;
};

const contentAssets: ContentAsset[] = [
  {
    id: "syllabus-n4-n6",
    title: "N4-N6 Computer Practice Syllabus",
    shortLabel: "N4-N6 Syllabus",
    subjectCodes: ["n5", "n6"],
    kind: "syllabus",
    format: "pdf",
    relativePath: "theory_and_guides/N4-N6 Computer Practice Syllabus.pdf",
    description:
      "Core syllabus boundary document for N5 and N6 topic coverage, progression, and paper expectations.",
    competencies: ["syllabus_scope", "topic_mapping", "paper_alignment"],
    paperTags: ["n5", "n6", "curriculum"],
    recommendedUse: ["teacher_reference"],
  },
  {
    id: "n5-lecturer-guide",
    title: "Computer Practice Lecturer Guide De Villiers N5",
    shortLabel: "N5 Lecturer Guide",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "pdf",
    relativePath:
      "theory_and_guides/COMPUTER PRACTICE LECTURER GUIDE DE VILLIERS N5-EduCoast.pdf",
    description:
      "Lecturer-level teaching and explanation guide for N5 concepts, task interpretation, and classroom framing.",
    competencies: ["theory", "word_processing", "spreadsheets", "teaching_script"],
    paperTags: ["n5", "guide"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "n5-study-guide",
    title: "Computer Practice N5 Study Guide",
    shortLabel: "N5 Study Guide",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "pptx",
    relativePath: "theory_and_guides/Computer Practice N5 Study Guide.pptx",
    description:
      "Student-facing N5 study guide material suitable for concept revision, classroom walkthroughs, and controlled remediation.",
    competencies: ["theory", "word_processing", "spreadsheets", "revision"],
    paperTags: ["n5", "study_guide"],
    recommendedUse: ["recovery", "teacher_reference"],
  },
  {
    id: "n5-theory-guide",
    title: "Computer Practice N5 Theory Guide",
    shortLabel: "N5 Theory Guide",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "pptx",
    relativePath: "theory_and_guides/Computer Practice N5 Theory Guide.pptx",
    description:
      "N5 theory-focused revision guide covering recall, definitions, and interpretation support.",
    competencies: ["theory_recall", "terminology", "interpretation"],
    paperTags: ["n5", "theory"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "n5-readiness-guide",
    title: "N5 Student Exam Readiness Guide",
    shortLabel: "N5 Readiness",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "docx",
    relativePath: "theory_and_guides/N5_Student_Exam_Readiness_Guide.docx",
    description:
      "Student readiness framing for discipline, preparation, and exam-week behaviour in the N5 stream.",
    competencies: ["exam_readiness", "time_discipline", "study_habits"],
    paperTags: ["n5", "readiness"],
    recommendedUse: ["recovery", "teacher_reference"],
  },
  {
    id: "n6-guide-doc",
    title: "Computer Practice N6 Guide",
    shortLabel: "N6 Guide",
    subjectCodes: ["n6"],
    kind: "guide",
    format: "docx",
    relativePath: "theory_and_guides/Computer Practice N6.docx",
    description:
      "N6 guidance material supporting advanced practical framing, communication topics, and theory support.",
    competencies: ["advanced_practical", "communication", "theory"],
    paperTags: ["n6", "guide"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "n6-theory-questions",
    title: "CPN6 Theory Questions",
    shortLabel: "N6 Theory Qs",
    subjectCodes: ["n6"],
    kind: "guide",
    format: "pdf",
    relativePath: "theory_and_guides/CPN6-Theory-questions.pdf",
    description:
      "N6 question bank for theory interpretation, written responses, and lecturer-led diagnostic use.",
    competencies: ["communication_theory", "theory_explanation", "interpretation"],
    paperTags: ["n6", "theory", "question_bank"],
    recommendedUse: ["recovery", "gate", "mock"],
  },
  {
    id: "n5-framework-spec",
    title: "N5 Locked Intervention System",
    shortLabel: "N5 Spec",
    subjectCodes: ["n5"],
    kind: "framework",
    format: "md",
    relativePath: "docs/n5-intervention-spec.md",
    description:
      "Teacher-facing intervention framework for N5 gate design, leak mapping, and timing rules.",
    competencies: ["intervention_design", "leak_mapping", "timing"],
    paperTags: ["n5", "framework"],
    recommendedUse: ["teacher_reference"],
  },
  {
    id: "n5-paper-mirror",
    title: "N5 Past Paper Mirror",
    shortLabel: "N5 Mirror",
    subjectCodes: ["n5"],
    kind: "framework",
    format: "md",
    relativePath: "docs/n5-past-paper-mirror.md",
    description:
      "Paper-structure analysis of N5 across multiple years used to defend gate design against real exam patterns.",
    competencies: ["paper_structure", "era_mapping", "section_design"],
    paperTags: ["n5", "paper_mirror"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "n5-lab-columns",
    title: "Lab 03 Columns",
    shortLabel: "Columns Lab",
    subjectCodes: ["n5"],
    kind: "lab",
    format: "html",
    relativePath: "labs/Lab_03_Columns.html",
    description:
      "Word-processing practice for column handling, page layout discipline, and text flow correction.",
    competencies: ["word_layout", "page_layout", "instruction_control"],
    paperTags: ["n5", "word"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "n5-lab-tables",
    title: "Lab 04 Tables",
    shortLabel: "Tables Lab",
    subjectCodes: ["n5"],
    kind: "lab",
    format: "html",
    relativePath: "labs/Lab_04_Tables.html",
    description:
      "Word-processing drill for table creation, alignment, and structured formatting under task instructions.",
    competencies: ["word_layout", "table_formatting", "manipulation"],
    paperTags: ["n5", "word"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "n5-lab-labels",
    title: "Lab 05 Labels",
    shortLabel: "Labels Lab",
    subjectCodes: ["n5"],
    kind: "lab",
    format: "html",
    relativePath: "labs/Lab_05_Labels.html",
    description:
      "Mail merge and label-production drill suited to Word output control and merge workflow practice.",
    competencies: ["mail_merge", "word_layout", "print_output"],
    paperTags: ["n5", "word", "mail_merge"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "n5-function-auditor-01",
    title: "Function Auditor 01",
    shortLabel: "Func Audit 01",
    subjectCodes: ["n5"],
    kind: "lab",
    format: "html",
    relativePath: "labs/Lab_06_Function_Auditor_01.html",
    description:
      "Spreadsheet function drill for identifying the correct formula choice from the wording of the task.",
    competencies: ["excel_functions", "instruction_control", "accuracy"],
    paperTags: ["n5", "spreadsheet"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "n5-function-auditor-04a",
    title: "Function Auditor 04A",
    shortLabel: "Func Audit 04A",
    subjectCodes: ["n5"],
    kind: "lab",
    format: "html",
    relativePath: "labs/Lab_06_Function_Auditor_04_a.html",
    description:
      "Spreadsheet drill for function interpretation, checking, and output verification under pressure.",
    competencies: ["excel_functions", "verification_discipline", "time_discipline"],
    paperTags: ["n5", "spreadsheet"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "n5-spreadsheet-test-2",
    title: "Spreadsheet Test 2",
    shortLabel: "Sheet Test 2",
    subjectCodes: ["n5"],
    kind: "lab",
    format: "html",
    relativePath: "labs/lab_spreadsheet_test_2.html",
    description:
      "Short spreadsheet test focused on formula execution, reading requirements, and practical rhythm.",
    competencies: ["excel_functions", "excel_referencing", "time_discipline"],
    paperTags: ["n5", "spreadsheet"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "n5-spreadsheet-test-3",
    title: "Spreadsheet Test 3",
    shortLabel: "Sheet Test 3",
    subjectCodes: ["n5", "n6"],
    kind: "lab",
    format: "html",
    relativePath: "labs/lab_spreadsheet_test_3.html",
    description:
      "Advanced spreadsheet simulation focused on presentation, charting, selection, and output discipline.",
    competencies: ["excel_functions", "charting", "print_output", "verification_discipline"],
    paperTags: ["n5", "n6", "spreadsheet"],
    recommendedUse: ["recovery", "gate", "mock"],
  },
  {
    id: "n5-final-boss-p1",
    title: "Spreadsheet Final Boss P1",
    shortLabel: "Final Boss P1",
    subjectCodes: ["n5"],
    kind: "lab",
    format: "html",
    relativePath: "labs/Spreadsheet_Final_Boss_P1_.html",
    description:
      "High-pressure spreadsheet practice asset suited to later-stage remediation before a full timed paper.",
    competencies: ["spreadsheet_accuracy", "time_discipline", "verification_discipline"],
    paperTags: ["n5", "spreadsheet", "mock"],
    recommendedUse: ["gate", "mock"],
  },
  {
    id: "n6-module3-hub",
    title: "N6 Module 3 Practice Hub",
    shortLabel: "N6 Module 3",
    subjectCodes: ["n6"],
    kind: "lab",
    format: "html",
    relativePath: "labs/Module_3_Information_Systems.html",
    description:
      "N6 information systems practice hub for lecturer-led explanation and concept rehearsal.",
    competencies: ["information_systems", "theory_explanation", "communication_theory"],
    paperTags: ["n6", "module_3", "theory"],
    recommendedUse: ["recovery", "teacher_reference"],
  },
  {
    id: "n6-module3-self-grade",
    title: "N6 Module 3 Self-Grading Practice",
    shortLabel: "N6 Self-Grade",
    subjectCodes: ["n6"],
    kind: "lab",
    format: "html",
    relativePath: "labs/Module_3_Information_Systems_Self-Grading_Practice_Updated.html",
    description:
      "Self-grading N6 information systems and theory drill with feedback suitable for recovery assignments.",
    competencies: ["information_systems", "theory_recall", "theory_explanation"],
    paperTags: ["n6", "module_3", "theory"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "n6-paper-2023",
    title: "N6 Computer Practice November 2023 Paper",
    shortLabel: "N6 2023 Paper",
    subjectCodes: ["n6"],
    kind: "past_paper",
    format: "pdf",
    relativePath: "past_papers/N6-COMPUTER-PRACTICE-14-NOV-2023studypaperscoza.pdf",
    description:
      "Recent N6 paper used to mirror current structure, weighting, and practical/theory demand.",
    competencies: ["paper_structure", "timed_mock", "advanced_practical"],
    paperTags: ["n6", "2023", "paper"],
    recommendedUse: ["gate", "mock", "teacher_reference"],
  },
  {
    id: "n6-memo-2023",
    title: "N6 Computer Practice November 2023 Memorandum",
    shortLabel: "N6 2023 Memo",
    subjectCodes: ["n6"],
    kind: "memo",
    format: "pdf",
    relativePath:
      "past_papers/N6-COMPUTER-PRACTICE-14-NOV-2023-MEMORANDUMstudypaperscoza.pdf",
    description:
      "Memo source for marking logic, answer method, and leak-focused remediation design in N6.",
    competencies: ["marking_logic", "memo_alignment", "remediation_design"],
    paperTags: ["n6", "2023", "memo"],
    recommendedUse: ["gate", "mock", "teacher_reference"],
  },
  {
    id: "n6-paper-2022",
    title: "N6 Computer Practice November 2022 Paper",
    shortLabel: "N6 2022 Paper",
    subjectCodes: ["n6"],
    kind: "past_paper",
    format: "pdf",
    relativePath: "past_papers/N6-Computer-Practice-November-2022studypaperscoza.pdf",
    description:
      "Recent N6 paper useful for alternate mock structure and cross-year comparison.",
    competencies: ["paper_structure", "timed_mock", "comparative_review"],
    paperTags: ["n6", "2022", "paper"],
    recommendedUse: ["mock", "teacher_reference"],
  },
  {
    id: "n6-memo-2022",
    title: "N6 Computer Practice November 2022 Memorandum",
    shortLabel: "N6 2022 Memo",
    subjectCodes: ["n6"],
    kind: "memo",
    format: "pdf",
    relativePath:
      "past_papers/N6-Computer-Practice-November-2022-Memorandumstudypaperscoza.pdf",
    description:
      "Memo support for validating N6 gate scoring and lecturer commentary against prior-paper answers.",
    competencies: ["memo_alignment", "marking_logic", "teacher_feedback"],
    paperTags: ["n6", "2022", "memo"],
    recommendedUse: ["gate", "mock", "teacher_reference"],
  },
];

export const assessmentResourcePlans: Record<string, AssessmentResourcePlan> = {
  "gate-01": {
    sourceAssetIds: ["syllabus-n4-n6", "n5-theory-guide", "n5-framework-spec"],
    remediationAssetIds: ["n5-theory-guide", "n5-readiness-guide"],
    sourceRationale:
      "This gate stabilises theory recall and command-location confusion before practical remediation begins.",
  },
  "gate-02": {
    sourceAssetIds: ["syllabus-n4-n6", "n5-paper-mirror", "n5-lecturer-guide"],
    remediationAssetIds: ["n5-readiness-guide"],
    sourceRationale:
      "Gate 02 targets high-loss file, path, and print control patterns repeatedly identified in N5 paper structures.",
  },
  "gate-03": {
    sourceAssetIds: ["n5-lecturer-guide", "n5-paper-mirror", "n5-study-guide"],
    remediationAssetIds: ["n5-lab-columns", "n5-lab-tables", "n5-lab-labels"],
    sourceRationale:
      "The Word gate is backed by N5 guide material and practical layout labs rather than generic formatting drills.",
  },
  "gate-04": {
    sourceAssetIds: ["n5-lecturer-guide", "n5-paper-mirror", "n5-study-guide"],
    remediationAssetIds: [
      "n5-function-auditor-01",
      "n5-function-auditor-04a",
      "n5-spreadsheet-test-2",
    ],
    sourceRationale:
      "The spreadsheet gate is grounded in formula choice, referencing, and checking patterns that drive N5 mark loss.",
  },
  "gate-05": {
    sourceAssetIds: ["syllabus-n4-n6", "n5-paper-mirror", "n5-study-guide"],
    remediationAssetIds: ["n5-spreadsheet-test-3", "n5-final-boss-p1"],
    sourceRationale:
      "This later-model gate mirrors notebook and integration behaviour rather than treating N5 as a static older-paper format.",
  },
  "gate-06": {
    sourceAssetIds: ["n5-paper-mirror", "syllabus-n4-n6", "n5-readiness-guide"],
    remediationAssetIds: ["n5-final-boss-p1", "n5-spreadsheet-test-3"],
    sourceRationale:
      "The final N5 gate should behave like a paper mirror with full-rubric pressure and targeted remedial fallback.",
  },
  "n6-gate-01": {
    sourceAssetIds: ["syllabus-n4-n6", "n6-guide-doc", "n6-theory-questions"],
    remediationAssetIds: ["n6-module3-hub", "n6-module3-self-grade"],
    sourceRationale:
      "The opening N6 gate anchors theory, information systems, and communication vocabulary before higher practical demands.",
  },
  "n6-gate-02": {
    sourceAssetIds: ["syllabus-n4-n6", "n6-guide-doc", "n6-paper-2023"],
    remediationAssetIds: ["n5-lab-columns", "n5-lab-tables", "n5-spreadsheet-test-3"],
    sourceRationale:
      "Advanced practical control is grounded in real N6 paper expectations and reinforced through Word/spreadsheet correction labs.",
  },
  "n6-gate-03": {
    sourceAssetIds: ["n6-guide-doc", "n6-paper-2023", "n6-memo-2023"],
    remediationAssetIds: ["n6-module3-hub", "n6-module3-self-grade"],
    sourceRationale:
      "Notebook and cloud integration are tied to current N6 paper evidence and lecturer support material rather than assumption.",
  },
  "n6-gate-04": {
    sourceAssetIds: ["n6-paper-2023", "n6-memo-2023", "n6-paper-2022", "n6-memo-2022"],
    remediationAssetIds: ["n6-module3-self-grade", "n5-spreadsheet-test-3"],
    sourceRationale:
      "The full N6 mock is backed by recent papers and memoranda so the final timed mirror is defensible against real exam evidence.",
  },
};

export function getAllContentAssets() {
  return contentAssets;
}

export function getContentAsset(assetId: string) {
  return contentAssets.find((asset) => asset.id === assetId) ?? null;
}

export function getContentAssets(assetIds: string[]) {
  return assetIds
    .map((assetId) => getContentAsset(assetId))
    .filter((asset): asset is ContentAsset => Boolean(asset));
}

export function getSubjectAssets(subjectCode: SubjectCode) {
  return contentAssets.filter((asset) => asset.subjectCodes.includes(subjectCode));
}

export function getAssessmentResourcePlan(assessmentId: string): AssessmentResourcePlan {
  return (
    assessmentResourcePlans[assessmentId] ?? {
      sourceAssetIds: [],
      remediationAssetIds: [],
      sourceRationale:
        "This gate still needs to be tied to a defined source pack inside the content registry.",
    }
  );
}

export function buildContentAssetHref(assetId: string) {
  const asset = getContentAsset(assetId);

  if (!asset) {
    return "#";
  }

  return asset.format === "html"
    ? `/resources/${asset.id}`
    : `/api/intervention/assets/${asset.id}`;
}
