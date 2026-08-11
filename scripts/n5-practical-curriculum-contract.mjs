import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const curriculumPath = path.join(root, "src/data/n5PracticalCurriculum.json");
const dashboardPath = path.join(root, "src/app/dashboard/page.tsx");
const packagePath = path.join(root, "package.json");
const artifactPaths = {
  markdown: path.join(root, "docs/sankofa-n5-practical-curriculum-pathway.md"),
  html: path.join(root, "public/nated5/sankofa-n5-practical-curriculum-pathway.html"),
  docx: path.join(root, "docs/Sankofa_N5_Practical_Curriculum_Pathway.docx"),
};

const curriculum = JSON.parse(fs.readFileSync(curriculumPath, "utf8"));
const dashboard = fs.readFileSync(dashboardPath, "utf8");
const packageJson = JSON.parse(fs.readFileSync(packagePath, "utf8"));
const markdown = fs.existsSync(artifactPaths.markdown) ? fs.readFileSync(artifactPaths.markdown, "utf8") : "";
const htmlArtifact = fs.existsSync(artifactPaths.html) ? fs.readFileSync(artifactPaths.html, "utf8") : "";
const failures = [];

const proofTaskTypes = new Set(curriculum.proofTaskTypes ?? []);
const remediationCategories = new Set(curriculum.remediationCategories ?? []);
const requiredProofTypes = [
  "paper_formula_proof",
  "paper_inspection_checklist",
  "true_false_correction",
  "pbq_practical",
  "timed_execution",
  "final_evidence_upload",
];
const requiredRemediation = [
  "memory_recall",
  "paper_inspection",
  "formula_logic",
  "file_control",
  "word_layout",
  "excel_functions",
  "instruction_control",
  "time_discipline",
  "verification_discipline",
];

if (curriculum.classModel?.durationWeeks !== "8-10") {
  failures.push("Curriculum must be an 8-10 week plan.");
}
if (curriculum.classModel?.classesPerWeek !== 3) {
  failures.push("Curriculum must use 3 classes per week.");
}
if (curriculum.classModel?.minutesPerClass !== 60) {
  failures.push("Each class must fit 60 minutes.");
}
if (curriculum.qualificationThresholdPercent !== 40) {
  failures.push("Qualification threshold must remain 40 percent.");
}
if ((curriculum.weeks ?? []).length !== 10) {
  failures.push("Curriculum must include 8 required weeks and 2 optional bridge weeks.");
}

for (const week of curriculum.weeks ?? []) {
  if (!Array.isArray(week.sessions) || week.sessions.length !== 3) {
    failures.push(`Week ${week.week}: expected exactly 3 class sessions.`);
    continue;
  }
  for (const session of week.sessions) {
    for (const field of [
      "focus",
      "targetSkill",
      "reasoningRequirement",
      "proofTask",
      "lmsExtensionTask",
      "remediationRule",
      "n6TransferLink",
    ]) {
      if (!String(session[field] ?? "").trim()) {
        failures.push(`Week ${week.week} class ${session.classNo}: missing ${field}.`);
      }
    }
  }
}

for (const proofType of requiredProofTypes) {
  if (!proofTaskTypes.has(proofType)) {
    failures.push(`Missing proof task type: ${proofType}.`);
  }
}
for (const category of requiredRemediation) {
  if (!remediationCategories.has(category)) {
    failures.push(`Missing remediation category: ${category}.`);
  }
}

const weights = Object.fromEntries(
  (curriculum.assessmentModel ?? []).map((item) => [item.code, item.weightPercent])
);
if (weights.assignment_1 !== 20 || weights.test_1 !== 30 || weights.internal_exam !== 50) {
  failures.push("Assessment weights must be Assignment 20, Test 1 30, Internal Exam 50.");
}

if (!/n5PracticalCurriculum/.test(dashboard) || !/Curriculum Pathway/.test(dashboard)) {
  failures.push("Dashboard must surface the N5 curriculum pathway.");
}
if (!/Paper Formula Proof/.test(dashboard) || !/Paper Inspection/.test(dashboard)) {
  failures.push("Dashboard must expose paper proof and inspection language.");
}
if (!packageJson.scripts?.["test:n5-practical-curriculum"]) {
  failures.push("package.json must expose test:n5-practical-curriculum.");
}

if (!fs.existsSync(artifactPaths.markdown) || !/Sankofa N5 Practical Curriculum Pathway/.test(markdown)) {
  failures.push("Markdown curriculum artifact must exist with the Sankofa curriculum title.");
}
if (
  !fs.existsSync(artifactPaths.html) ||
  !/<meta name="viewport"/.test(htmlArtifact) ||
  !/sankofa-tech-wide\.png/.test(htmlArtifact)
) {
  failures.push("Responsive HTML curriculum artifact must exist with viewport metadata and Sankofa logo.");
}
if (!fs.existsSync(artifactPaths.docx) || fs.statSync(artifactPaths.docx).size < 10000) {
  failures.push("DOCX curriculum artifact must exist and be non-empty.");
}
if (failures.length) {
  console.error("N5 practical curriculum contract failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `N5 practical curriculum contract passed: ${curriculum.weeks.length} weeks, ${curriculum.weeks.length * 3} classes.`
);
