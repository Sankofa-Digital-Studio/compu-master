import type { SubjectCode } from "@/lib/interventionAttempt";
import { nated5Gates } from "@/lib/nated5GateLibrary";
import { nated6Gates } from "@/lib/nated6GateLibrary";
import { catGates } from "@/lib/catGateLibrary";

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

export type ExtractedEvidence = {
  id: string;
  title: string;
  assetId: string;
  subjectCodes: SubjectCode[];
  category:
    | "paper_structure"
    | "memo_logic"
    | "guide_principle"
    | "lab_pattern"
    | "syllabus_scope";
  summary: string;
};

function inferSubjectCodeFromAssessmentId(assessmentId: string): SubjectCode {
  if (assessmentId.startsWith("n6-")) {
    return "n6";
  }

  if (assessmentId.startsWith("cat-")) {
    return "cat";
  }

  return "n5";
}

const contentAssets: ContentAsset[] = [
  {
    id: "syllabus-n4-n6",
    title: "N4-N6 Computer Practice Syllabus",
    shortLabel: "N4-N6 Syllabus",
    subjectCodes: ["n5", "n6"],
    kind: "syllabus",
    format: "pdf",
    relativePath: "theory_and_guides/Nated/N4-N6 Computer Practice Syllabus.pdf",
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
      "theory_and_guides/Nated/Nated_5/COMPUTER PRACTICE LECTURER GUIDE DE VILLIERS N5-EduCoast.pdf",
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
    relativePath: "theory_and_guides/Nated/Nated_5/Computer Practice N5 Study Guide.pptx",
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
    relativePath: "theory_and_guides/Nated/Nated_5/Computer Practice N5 Theory Guide.pptx",
    description:
      "N5 theory-focused revision guide covering recall, definitions, and interpretation support.",
    competencies: ["theory_recall", "terminology", "interpretation"],
    paperTags: ["n5", "theory"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "cat-learner-gates",
    title: "CAT Source-Led Learner Gates",
    shortLabel: "CAT Gates",
    subjectCodes: ["cat"],
    kind: "guide",
    format: "html",
    relativePath: "public/cat/learner-gates.html",
    description:
      "Mobile-responsive CAT NSC first-wave learner gate artifact for file evidence and theory pressure.",
    competencies: ["screenshot_evidence", "theory_explanation", "ied_integration"],
    paperTags: ["cat", "source_led", "paper_1", "paper_2"],
    recommendedUse: ["recovery", "gate", "teacher_reference"],
  },
  {
    id: "cat-lecturer-pack",
    title: "CAT Lecturer Gate Pack",
    shortLabel: "CAT Lecturer",
    subjectCodes: ["cat"],
    kind: "guide",
    format: "docx",
    relativePath: "docs/CAT_Lecturer_Gate_Pack.docx",
    description:
      "Lecturer script, CBT framing, conceptual why, marking rubric, leak identifiers, and custom learning paths for CAT first-wave gates.",
    competencies: ["teaching_script", "marking", "leak_mapping"],
    paperTags: ["cat", "lecturer", "source_led"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "cat-content-manifest",
    title: "CAT Content Manifest",
    shortLabel: "CAT Manifest",
    subjectCodes: ["cat"],
    kind: "framework",
    format: "md",
    relativePath: "docs/cat-content-manifest.md",
    description:
      "File-by-file CAT_NSC source classification showing Paper 1, Paper 2, application area, reproducibility, and promoted gate linkage.",
    competencies: ["source_audit", "paper_mirror", "readiness"],
    paperTags: ["cat", "manifest"],
    recommendedUse: ["teacher_reference"],
  },
  {
    id: "cat-critic-loop",
    title: "CAT First Wave Critic Loop",
    shortLabel: "CAT Critic",
    subjectCodes: ["cat"],
    kind: "framework",
    format: "md",
    relativePath: "docs/cat-critic-loop.md",
    description:
      "3-pass critic-loop review for CAT first-wave implementation, maintainability, and security readiness.",
    competencies: ["critic_loop", "implementation_review", "security"],
    paperTags: ["cat", "critic_loop"],
    recommendedUse: ["teacher_reference"],
  },
  {
    id: "n5-readiness-guide",
    title: "N5 Student Exam Readiness Guide",
    shortLabel: "N5 Readiness",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "docx",
    relativePath: "theory_and_guides/Nated/Nated_5/N5_Student_Exam_Readiness_Guide.docx",
    description:
      "Student readiness framing for discipline, preparation, and exam-week behaviour in the N5 stream.",
    competencies: ["exam_readiness", "time_discipline", "study_habits"],
    paperTags: ["n5", "readiness"],
    recommendedUse: ["recovery", "teacher_reference"],
  },
  {
    id: "nated5-learner-gates",
    title: "Nated 5 Source-Led Learner Gates",
    shortLabel: "Nated 5 Gates",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "html",
    relativePath: "public/nated5/learner-gates.html",
    description:
      "Mobile-responsive learner gate library built from syllabus-aligned Nated_5 textbook snippets with CBT progression and evidence requirements.",
    competencies: ["source_led_learning", "cbt_progression", "student_evidence"],
    paperTags: ["n5", "nated5", "gate_library"],
    recommendedUse: ["recovery", "gate", "teacher_reference"],
  },
  {
    id: "nated5-lecturer-pack",
    title: "Nated 5 Lecturer Gate Pack",
    shortLabel: "Nated 5 Lecturer",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "docx",
    relativePath: "docs/Nated_5_Lecturer_Gate_Pack.docx",
    description:
      "Lecturer script, conceptual why, marking cues, evidence table, and leak identifiers for the Nated_5 source-led gates.",
    competencies: ["teaching_script", "marking", "leak_mapping"],
    paperTags: ["n5", "nated5", "lecturer"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "nated5-content-manifest",
    title: "Nated 5 Content Manifest",
    shortLabel: "Nated 5 Manifest",
    subjectCodes: ["n5"],
    kind: "framework",
    format: "md",
    relativePath: "docs/nated5-content-manifest.md",
    description:
      "File-by-file classification of the Nated_5 upload set showing primary, support, assessment, data, archive, and excluded material.",
    competencies: ["source_audit", "syllabus_alignment", "space_control"],
    paperTags: ["n5", "nated5", "manifest"],
    recommendedUse: ["teacher_reference"],
  },
  {
    id: "n6-guide-doc",
    title: "Computer Practice N6 Guide",
    shortLabel: "N6 Guide",
    subjectCodes: ["n6"],
    kind: "guide",
    format: "docx",
    relativePath: "theory_and_guides/Nated/Nated_6/Computer Practice N6.docx",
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
    relativePath: "theory_and_guides/Nated/Nated_6/CPN6-Theory-questions.pdf",
    description:
      "N6 question bank for theory interpretation, written responses, and lecturer-led diagnostic use.",
    competencies: ["communication_theory", "theory_explanation", "interpretation"],
    paperTags: ["n6", "theory", "question_bank"],
    recommendedUse: ["recovery", "gate", "mock"],
  },
  {
    id: "nated6-learner-gates",
    title: "Nated 6 Source-Led Learner Gates",
    shortLabel: "Nated 6 Gates",
    subjectCodes: ["n6"],
    kind: "guide",
    format: "html",
    relativePath: "public/nated6/learner-gates.html",
    description:
      "Mobile-responsive Sankofa N6 CBT gate library for Modules 2-5 with source-led progression, evidence, and leak routing.",
    competencies: ["cbt_progression", "scenario_reasoning", "leak_mapping"],
    paperTags: ["n6", "source_led", "modules_2_5"],
    recommendedUse: ["recovery", "gate", "teacher_reference"],
  },
  {
    id: "nated6-lecturer-pack",
    title: "Nated 6 Lecturer Gate Pack",
    shortLabel: "Nated 6 Lecturer",
    subjectCodes: ["n6"],
    kind: "guide",
    format: "docx",
    relativePath: "docs/Nated_6_Lecturer_Gate_Pack.docx",
    description:
      "Lecturer script, conceptual why, CBT progression, evidence list, and leak identifiers for the N6 source-led gates.",
    competencies: ["teaching_script", "marking", "student_progression"],
    paperTags: ["n6", "lecturer", "source_led"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "nated6-content-manifest",
    title: "Nated 6 Content Manifest",
    shortLabel: "Nated 6 Manifest",
    subjectCodes: ["n6"],
    kind: "framework",
    format: "md",
    relativePath: "docs/nated6-content-manifest.md",
    description:
      "File-by-file classification of the N6 Module 2-5 source packs showing primary, support, assessment, data, and archive material.",
    competencies: ["source_audit", "syllabus_alignment", "critic_loop"],
    paperTags: ["n6", "manifest", "modules_2_5"],
    recommendedUse: ["teacher_reference"],
  },
  {
    id: "nated6-exam-mastery-outline",
    title: "Nated 6 Exam Mastery Outline",
    shortLabel: "Nated 6 Exam Mastery",
    subjectCodes: ["n6"],
    kind: "framework",
    format: "md",
    relativePath: "docs/nated6-exam-mastery-outline.md",
    description:
      "Last-priority N6 exam mastery plan that uses recent paper patterns after the source-led gates are stable.",
    competencies: ["exam_patterning", "scenario_reasoning", "marking"],
    paperTags: ["n6", "exam_mastery", "past_papers"],
    recommendedUse: ["teacher_reference", "mock"],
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
      "Lecturer-facing intervention framework for N5 gate design, leak mapping, and timing rules.",
    competencies: ["intervention_design", "leak_mapping", "timing"],
    paperTags: ["n5", "framework"],
    recommendedUse: ["teacher_reference"],
  },
  {
    id: "topic2-s1a-student-cbt",
    title: "Topic 2 Section 1A Student CBT Guide",
    shortLabel: "T2 1A CBT",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "html",
    relativePath: "public/topic2-section1a-student-cbt.html",
    description:
      "Mobile-responsive CBT guide for LAN, MAN, WAN, and Internet classification with clue-first answer discipline.",
    competencies: ["network_types", "scenario_classification", "instruction_control"],
    paperTags: ["n5", "topic2", "section1a", "cbt"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "topic2-s1a-lecturer-script",
    title: "Topic 2 Section 1A Lecturer Script and Marking Guide",
    shortLabel: "T2 1A Lecturer",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "md",
    relativePath: "docs/topic2-section1a-lecturer-script.md",
    description:
      "Lecturer script, conceptual explanation, marking map, and leak identifier for the Topic 2 Section 1A path.",
    competencies: ["teaching_script", "leak_mapping", "network_classification"],
    paperTags: ["n5", "topic2", "section1a", "lecturer"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "topic2-s1a-lecturer-docx",
    title: "Topic 2 Section 1A Lecturer Pack",
    shortLabel: "T2 1A DOCX",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "docx",
    relativePath: "docs/Topic_2_Section_1A_Lecturer_Pack.docx",
    description:
      "Professionally formatted lecturer pack with table of contents, script, CBT framing, marking guide, and learning-path decisions.",
    competencies: ["teaching_script", "marking", "student_progression"],
    paperTags: ["n5", "topic2", "section1a", "lecturer"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "topic2-s1b-student-cbt",
    title: "Topic 2 Section 1B Student CBT Guide",
    shortLabel: "T2 1B CBT",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "html",
    relativePath: "public/topic2-section1b-student-cbt.html",
    description:
      "Mobile-responsive CBT guide for identifying network components, connection devices, and their scenario roles.",
    competencies: ["network_components", "connection_devices", "scenario_interpretation"],
    paperTags: ["n5", "topic2", "section1b", "cbt"],
    recommendedUse: ["recovery", "gate"],
  },
  {
    id: "topic2-s1b-lecturer-script",
    title: "Topic 2 Section 1B Lecturer Script and Marking Guide",
    shortLabel: "T2 1B Lecturer",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "md",
    relativePath: "docs/topic2-section1b-lecturer-script.md",
    description:
      "Lecturer script, conceptual explanation, marking map, and leak identifier for the Topic 2 Section 1B path.",
    competencies: ["teaching_script", "leak_mapping", "network_components"],
    paperTags: ["n5", "topic2", "section1b", "lecturer"],
    recommendedUse: ["teacher_reference", "gate"],
  },
  {
    id: "topic2-s1b-lecturer-docx",
    title: "Topic 2 Section 1B Lecturer Pack",
    shortLabel: "T2 1B DOCX",
    subjectCodes: ["n5"],
    kind: "guide",
    format: "docx",
    relativePath: "docs/Topic_2_Section_1B_Lecturer_Pack.docx",
    description:
      "Professionally formatted lecturer pack with table of contents, script, CBT framing, marking guide, and learning-path decisions for Section 1B.",
    competencies: ["teaching_script", "marking", "student_progression"],
    paperTags: ["n5", "topic2", "section1b", "lecturer"],
    recommendedUse: ["teacher_reference", "gate"],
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

const nated5AssessmentResourcePlans: Record<string, AssessmentResourcePlan> =
  Object.fromEntries(
    nated5Gates.map((gate) => [
      gate.id,
      {
        sourceAssetIds: ["syllabus-n4-n6", "nated5-learner-gates", "nated5-lecturer-pack", "nated5-content-manifest"],
        remediationAssetIds: ["nated5-learner-gates", "nated5-lecturer-pack", "n5-readiness-guide"],
        sourceRationale: `${gate.gateLabel} is source-led from ${gate.primarySources
          .map((source) => source.label)
          .join(", ") || "the Nated_5 source library"} and is marked through learner evidence, lecturer assessment, and leak identifier ${gate.leakCode}.`,
      } satisfies AssessmentResourcePlan,
    ])
  );

const nated6AssessmentResourcePlans: Record<string, AssessmentResourcePlan> =
  Object.fromEntries(
    nated6Gates.map((gate) => [
      gate.id,
      {
        sourceAssetIds: ["syllabus-n4-n6", "nated6-learner-gates", "nated6-lecturer-pack", "nated6-content-manifest", "nated6-exam-mastery-outline"],
        remediationAssetIds: ["nated6-learner-gates", "nated6-lecturer-pack", "n6-theory-questions"],
        sourceRationale: `${gate.gateLabel} uses the N6 Sankofa source pack for ${gate.moduleTitle}, treats the syllabus as a floor, and routes learner evidence through leak identifier ${gate.leakCode}.`,
      } satisfies AssessmentResourcePlan,
    ])
  );

const catAssessmentResourcePlans: Record<string, AssessmentResourcePlan> =
  Object.fromEntries(
    catGates.map((gate) => [
      gate.id,
      {
        sourceAssetIds: ["cat-learner-gates", "cat-lecturer-pack", "cat-content-manifest", "cat-critic-loop"],
        remediationAssetIds: ["cat-learner-gates", "cat-lecturer-pack"],
        sourceRationale: `${gate.gateLabel} uses CAT_NSC source evidence for ${gate.paper}, preserves CAT as its own NSC mirror, and routes learner evidence through leak identifier ${gate.leakCode}.`,
      } satisfies AssessmentResourcePlan,
    ])
  );

export const assessmentResourcePlans: Record<string, AssessmentResourcePlan> = {
  ...nated5AssessmentResourcePlans,
  ...nated6AssessmentResourcePlans,
  ...catAssessmentResourcePlans,
  "gate-01": {
    sourceAssetIds: ["syllabus-n4-n6", "nated5-learner-gates", "nated5-content-manifest"],
    remediationAssetIds: ["nated5-learner-gates", "n5-theory-guide", "n5-readiness-guide"],
    sourceRationale:
      "This gate now starts from Nated_5 textbook snippets and stabilises theory recall before practical remediation begins.",
  },
  "gate-01b": {
    sourceAssetIds: [
      "syllabus-n4-n6",
      "nated5-learner-gates",
      "n5-theory-guide",
      "topic2-s1a-student-cbt",
      "topic2-s1a-lecturer-script",
    ],
    remediationAssetIds: [
      "topic2-s1a-student-cbt",
      "n5-theory-guide",
      "topic2-s1a-lecturer-docx",
    ],
    sourceRationale:
      "Topic 2 Section 1A is now a built CBT gate: students classify LAN, MAN, WAN, and Internet scenarios by reading coverage clues before choosing an answer.",
  },
  "gate-01b2": {
    sourceAssetIds: [
      "syllabus-n4-n6",
      "nated5-learner-gates",
      "n5-theory-guide",
      "topic2-s1b-student-cbt",
      "topic2-s1b-lecturer-script",
    ],
    remediationAssetIds: [
      "topic2-s1b-student-cbt",
      "n5-theory-guide",
      "topic2-s1b-lecturer-docx",
    ],
    sourceRationale:
      "Topic 2 Section 1B extends classification into network components: students must identify what a device or role does in the scenario before selecting the answer.",
  },
  "gate-02": {
    sourceAssetIds: ["syllabus-n4-n6", "nated5-learner-gates", "nated5-lecturer-pack"],
    remediationAssetIds: ["nated5-learner-gates", "n5-readiness-guide"],
    sourceRationale:
      "Gate 02 targets file and path control using the Nated_5 Topic 1 Section 3 source snippets and lecturer evidence cues.",
  },
  "gate-03": {
    sourceAssetIds: ["nated5-learner-gates", "nated5-lecturer-pack", "n5-study-guide"],
    remediationAssetIds: ["nated5-learner-gates", "n5-lab-columns", "n5-lab-tables", "n5-lab-labels"],
    sourceRationale:
      "The Word gate is backed by N5 guide material and practical layout labs rather than generic formatting drills.",
  },
  "gate-04": {
    sourceAssetIds: ["nated5-learner-gates", "nated5-lecturer-pack", "n5-study-guide"],
    remediationAssetIds: [
      "nated5-learner-gates",
      "n5-function-auditor-01",
      "n5-function-auditor-04a",
      "n5-spreadsheet-test-2",
    ],
    sourceRationale:
      "The spreadsheet gate is grounded in formula choice, referencing, and checking patterns that drive N5 mark loss.",
  },
  "gate-05": {
    sourceAssetIds: ["syllabus-n4-n6", "nated5-learner-gates", "nated5-lecturer-pack"],
    remediationAssetIds: ["nated5-learner-gates", "n5-spreadsheet-test-3", "n5-final-boss-p1"],
    sourceRationale:
      "This later-model gate mirrors notebook and integration behaviour rather than treating N5 as a static older-paper format.",
  },
  "gate-06": {
    sourceAssetIds: ["nated5-learner-gates", "nated5-lecturer-pack", "syllabus-n4-n6", "n5-readiness-guide"],
    remediationAssetIds: ["nated5-learner-gates", "n5-final-boss-p1", "n5-spreadsheet-test-3"],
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

const extractedEvidenceItems: ExtractedEvidence[] = [
  {
    id: "ev-n5-legacy-vs-later",
    title: "N5 paper structure changed across eras",
    assetId: "n5-paper-mirror",
    subjectCodes: ["n5"],
    category: "paper_structure",
    summary:
      "The N5 mirror notes distinguish an older model with database emphasis from a later model that foregrounds notebook and integration.",
  },
  {
    id: "ev-n5-later-model-weights",
    title: "N5 later-model structure foregrounds notebook/integration",
    assetId: "n5-paper-mirror",
    subjectCodes: ["n5"],
    category: "paper_structure",
    summary:
      "The mirror notes treat the 2022/2023 structure as the strongest current default: theory plus Word, spreadsheet, notebook, and integration.",
  },
  {
    id: "ev-n5-word-method",
    title: "N5 Word marks depend on correct tool use",
    assetId: "n5-lecturer-guide",
    subjectCodes: ["n5"],
    category: "guide_principle",
    summary:
      "The N5 guide supports method-based Word work such as layout tools, tables, labels, and controlled formatting rather than appearance-only shortcuts.",
  },
  {
    id: "ev-n5-spreadsheet-method",
    title: "N5 spreadsheet marks depend on formula and verification control",
    assetId: "n5-study-guide",
    subjectCodes: ["n5"],
    category: "guide_principle",
    summary:
      "The N5 study material supports formula choice, reference stability, sorting, and output checking as central spreadsheet competencies.",
  },
  {
    id: "ev-n5-file-print-loss",
    title: "N5 papers repeatedly expose file and print losses",
    assetId: "n5-paper-mirror",
    subjectCodes: ["n5"],
    category: "paper_structure",
    summary:
      "The N5 mirror notes repeatedly call out file management, output control, and instruction discipline as stable high-loss areas across papers.",
  },
  {
    id: "ev-n5-intervention-order",
    title: "N5 intervention model is theory first, then controlled practical",
    assetId: "n5-framework-spec",
    subjectCodes: ["n5"],
    category: "guide_principle",
    summary:
      "The N5 intervention framework starts with command and theory control before moving into practical gates under locked timing.",
  },
  {
    id: "ev-topic2-s1a-clue-method",
    title: "Topic 2 Section 1A marks depend on coverage clues",
    assetId: "topic2-s1a-lecturer-script",
    subjectCodes: ["n5"],
    category: "guide_principle",
    summary:
      "The lecturer script requires students to identify the coverage clue first, then name LAN, MAN, WAN, or Internet-as-WAN with a short justification.",
  },
  {
    id: "ev-topic2-s1a-cbt-progression",
    title: "Topic 2 Section 1A CBT path moves from guided recall to gate evidence",
    assetId: "topic2-s1a-student-cbt",
    subjectCodes: ["n5"],
    category: "lab_pattern",
    summary:
      "The student CBT guide frames Section 1A as a progression from guided clue reading into the timed challenge gate and leak-based recovery.",
  },
  {
    id: "ev-topic2-s1b-role-method",
    title: "Topic 2 Section 1B marks depend on device-role clues",
    assetId: "topic2-s1b-lecturer-script",
    subjectCodes: ["n5"],
    category: "guide_principle",
    summary:
      "The lecturer script requires students to identify the role clue first, then choose the correct network component or connection device.",
  },
  {
    id: "ev-topic2-s1b-cbt-progression",
    title: "Topic 2 Section 1B CBT path moves from role recognition to gate evidence",
    assetId: "topic2-s1b-student-cbt",
    subjectCodes: ["n5"],
    category: "lab_pattern",
    summary:
      "The student CBT guide frames Section 1B as a progression from guided component recognition into timed role-based scenario decisions.",
  },
  {
    id: "ev-n5-lab-columns",
    title: "Columns lab reinforces Word layout control",
    assetId: "n5-lab-columns",
    subjectCodes: ["n5"],
    category: "lab_pattern",
    summary:
      "The columns lab supports column handling and layout control as a remediation pattern before a timed Word gate.",
  },
  {
    id: "ev-n5-lab-tables",
    title: "Tables lab reinforces structured formatting",
    assetId: "n5-lab-tables",
    subjectCodes: ["n5"],
    category: "lab_pattern",
    summary:
      "The tables lab reinforces using real table structure and formatting discipline instead of alignment shortcuts.",
  },
  {
    id: "ev-n5-lab-labels",
    title: "Labels lab reinforces merge workflow and output",
    assetId: "n5-lab-labels",
    subjectCodes: ["n5"],
    category: "lab_pattern",
    summary:
      "The labels lab provides a remediation path for data-source, merge-field, preview, and final output sequencing.",
  },
  {
    id: "ev-n5-func-auditor",
    title: "Function auditor labs isolate method-choice errors",
    assetId: "n5-function-auditor-01",
    subjectCodes: ["n5"],
    category: "lab_pattern",
    summary:
      "The function auditor pattern isolates spreadsheet wording-to-function selection before full timed pressure resumes.",
  },
  {
    id: "ev-n5-final-boss",
    title: "Final Boss lab is a high-pressure spreadsheet rehearsal",
    assetId: "n5-final-boss-p1",
    subjectCodes: ["n5"],
    category: "lab_pattern",
    summary:
      "The Final Boss asset functions as a late-stage pressure rehearsal for spreadsheet accuracy, output, and timing.",
  },
  {
    id: "ev-n6-syllabus-scope",
    title: "N6 scope sits inside the broader N4-N6 syllabus",
    assetId: "syllabus-n4-n6",
    subjectCodes: ["n6"],
    category: "syllabus_scope",
    summary:
      "The N4-N6 syllabus file is the boundary document for N6 topic scope, progression, and paper alignment.",
  },
  {
    id: "ev-n6-theory-bank",
    title: "N6 theory question bank supports communication and explanation work",
    assetId: "n6-theory-questions",
    subjectCodes: ["n6"],
    category: "guide_principle",
    summary:
      "The N6 theory question bank is the main local basis for theory interpretation and explanation-focused remediation.",
  },
  {
    id: "ev-n6-module3-pattern",
    title: "N6 Module 3 materials support information-systems reasoning",
    assetId: "n6-module3-self-grade",
    subjectCodes: ["n6"],
    category: "lab_pattern",
    summary:
      "The Module 3 self-grading materials reinforce information systems, terminology, and lecturer-supported theory correction.",
  },
  {
    id: "ev-n6-current-paper-baseline",
    title: "Recent N6 papers provide the current mock baseline",
    assetId: "n6-paper-2023",
    subjectCodes: ["n6"],
    category: "paper_structure",
    summary:
      "The 2023 N6 paper is being used as the strongest current full-mock baseline for gate release and timing expectations.",
  },
  {
    id: "ev-n6-cross-year-check",
    title: "Cross-year N6 paper comparison reduces overfitting",
    assetId: "n6-paper-2022",
    subjectCodes: ["n6"],
    category: "paper_structure",
    summary:
      "The 2022 N6 paper is kept as a second comparison point so the final mock is not built around one year only.",
  },
  {
    id: "ev-n6-memo-marking",
    title: "N6 memoranda support method-sensitive marking",
    assetId: "n6-memo-2023",
    subjectCodes: ["n6"],
    category: "memo_logic",
    summary:
      "The 2023 N6 memo is the main local basis for method-sensitive marking logic, lecturer commentary, and remediation design.",
  },
  {
    id: "ev-n6-practical-guide",
    title: "N6 guide supports advanced practical framing",
    assetId: "n6-guide-doc",
    subjectCodes: ["n6"],
    category: "guide_principle",
    summary:
      "The N6 guide is the main local lecturer-facing frame for advanced practical, workflow, and communication expectations.",
  },
  {
    id: "ev-cat-paper1-evidence",
    title: "CAT Paper 1 needs evidence-controlled practical method",
    assetId: "cat-content-manifest",
    subjectCodes: ["cat"],
    category: "paper_structure",
    summary:
      "The CAT first-wave manifest promotes file-path, metadata, folder, zip, naming, and screenshot evidence because these practical proof steps protect part marks.",
  },
  {
    id: "ev-cat-paper2-theory",
    title: "CAT Paper 2 needs full-sentence scenario explanation",
    assetId: "cat-content-manifest",
    subjectCodes: ["cat"],
    category: "memo_logic",
    summary:
      "The CAT theory-pressure gate treats command words, CAT terminology, scenario consequence, and mark allocation as the core Paper 2 answer discipline.",
  },
  {
    id: "ev-cat-critic-loop",
    title: "CAT first wave keeps the NSC mirror separate from N5/N6",
    assetId: "cat-critic-loop",
    subjectCodes: ["cat"],
    category: "guide_principle",
    summary:
      "The critic loop records that CAT reuses the shared intervention engine but keeps its own source mirror, leak taxonomy, guided simulator path, and IED progression.",
  },
];

const nated5AssessmentEvidencePlans: Record<string, string[]> = Object.fromEntries(
  nated5Gates.map((gate) => [
    gate.id,
    ["ev-n5-intervention-order", "ev-n5-file-print-loss"],
  ])
);

const nated6AssessmentEvidencePlans: Record<string, string[]> = Object.fromEntries(
  nated6Gates.map((gate) => [
    gate.id,
    ["ev-n6-syllabus-scope", "ev-n6-practical-guide", "ev-n6-memo-marking"],
  ])
);

const catAssessmentEvidencePlans: Record<string, string[]> = Object.fromEntries(
  catGates.map((gate) => [
    gate.id,
    gate.id.includes("theory")
      ? ["ev-cat-paper2-theory", "ev-cat-critic-loop"]
      : ["ev-cat-paper1-evidence", "ev-cat-critic-loop"],
  ])
);

export const assessmentEvidencePlans: Record<string, string[]> = {
  ...nated5AssessmentEvidencePlans,
  ...nated6AssessmentEvidencePlans,
  ...catAssessmentEvidencePlans,
  "gate-01": ["ev-n5-intervention-order", "ev-n5-file-print-loss"],
  "gate-01b": [
    "ev-topic2-s1a-clue-method",
    "ev-topic2-s1a-cbt-progression",
    "ev-n5-intervention-order",
  ],
  "gate-01b2": [
    "ev-topic2-s1b-role-method",
    "ev-topic2-s1b-cbt-progression",
    "ev-n5-intervention-order",
  ],
  "gate-02": ["ev-n5-file-print-loss", "ev-n5-intervention-order"],
  "gate-03": ["ev-n5-word-method", "ev-n5-lab-columns", "ev-n5-lab-tables", "ev-n5-lab-labels"],
  "gate-04": ["ev-n5-spreadsheet-method", "ev-n5-func-auditor"],
  "gate-05": ["ev-n5-legacy-vs-later", "ev-n5-later-model-weights", "ev-n5-final-boss"],
  "gate-06": ["ev-n5-legacy-vs-later", "ev-n5-later-model-weights", "ev-n5-final-boss"],
  "n6-gate-01": ["ev-n6-syllabus-scope", "ev-n6-theory-bank", "ev-n6-module3-pattern"],
  "n6-gate-02": ["ev-n6-practical-guide", "ev-n6-current-paper-baseline"],
  "n6-gate-03": ["ev-n6-practical-guide", "ev-n6-module3-pattern", "ev-n6-memo-marking"],
  "n6-gate-04": ["ev-n6-current-paper-baseline", "ev-n6-cross-year-check", "ev-n6-memo-marking"],
};

function buildAutoResourcePlan(assessmentId: string): AssessmentResourcePlan {
  const subjectCode = inferSubjectCodeFromAssessmentId(assessmentId);
  const subjectAssets = getSubjectAssets(subjectCode);
  const sourceAssetIds = subjectAssets
    .filter(
      (asset) =>
        asset.recommendedUse.includes("gate") ||
        asset.recommendedUse.includes("teacher_reference")
    )
    .slice(0, 4)
    .map((asset) => asset.id);
  const remediationAssetIds = subjectAssets
    .filter((asset) => asset.recommendedUse.includes("recovery"))
    .slice(0, 5)
    .map((asset) => asset.id);

  return {
    sourceAssetIds,
    remediationAssetIds,
    sourceRationale:
      sourceAssetIds.length || remediationAssetIds.length
        ? "Auto-derived from subject-tagged registry assets to reduce manual gate mapping fragility."
        : "No subject-tagged assets were found for this gate. Lecturer mapping is still required.",
  };
}

function buildAutoEvidencePlan(assessmentId: string) {
  const subjectCode = inferSubjectCodeFromAssessmentId(assessmentId);
  return extractedEvidenceItems
    .filter((item) => item.subjectCodes.includes(subjectCode))
    .slice(0, 4)
    .map((item) => item.id);
}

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
  return assessmentResourcePlans[assessmentId] ?? buildAutoResourcePlan(assessmentId);
}

export function getExtractedEvidence(evidenceId: string) {
  return extractedEvidenceItems.find((item) => item.id === evidenceId) ?? null;
}

export function getExtractedEvidenceItems(evidenceIds: string[]) {
  return evidenceIds
    .map((evidenceId) => getExtractedEvidence(evidenceId))
    .filter((item): item is ExtractedEvidence => Boolean(item));
}

export function getAssessmentEvidencePlan(assessmentId: string) {
  return assessmentEvidencePlans[assessmentId] ?? buildAutoEvidencePlan(assessmentId);
}

export function hasExplicitAssessmentResourcePlan(assessmentId: string) {
  return Object.hasOwn(assessmentResourcePlans, assessmentId);
}

export function hasExplicitAssessmentEvidencePlan(assessmentId: string) {
  return Object.hasOwn(assessmentEvidencePlans, assessmentId);
}

export function getAllExtractedEvidence() {
  return extractedEvidenceItems;
}

export function getInferredSubjectForAssessment(assessmentId: string) {
  return inferSubjectCodeFromAssessmentId(assessmentId);
}

export function buildContentAssetHref(assetId: string) {
  const asset = getContentAsset(assetId);

  if (!asset) {
    return "#";
  }

  return `/api/intervention/assets/${asset.id}`;
}
