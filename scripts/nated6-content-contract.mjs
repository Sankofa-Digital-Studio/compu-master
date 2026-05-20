import fs from "node:fs";
import path from "node:path";
import nated6Data from "../src/data/nated6GateSnippets.json" with { type: "json" };

const root = process.cwd();
const failures = [];
const nated6Root = path.join(root, "theory_and_guides", "Nated", "Nated_6", "Text_Book");

function walkFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return walkFiles(full);
    }
    return [full];
  });
}

const actualFiles = walkFiles(nated6Root).map((file) => path.relative(root, file).split(path.sep).join("/"));
const manifestFiles = new Set(nated6Data.manifest.map((item) => item.relativePath));

for (const gateId of [
  "n6-module2-source",
  "n6-module3-answer-engine",
  "n6-module4-command-sim",
  "n6-module5-security",
]) {
  const gate = nated6Data.gates.find((item) => item.id === gateId);
  if (!gate) {
    failures.push(`Missing Nated_6 gate: ${gateId}`);
    continue;
  }
  for (const field of ["integrationFocus", "learnerTask", "lecturerAssessment", "leakCode"]) {
    if (!gate[field]) {
      failures.push(`${gateId} is missing ${field}`);
    }
  }
  if (!gate.evidence?.length) {
    failures.push(`${gateId} has no lecturer-markable evidence.`);
  }
  if (gate.progression?.length !== 3 || !gate.progression.join(" ").includes("ELIM 15")) {
    failures.push(`${gateId} does not carry ELIM 15, ELIM 18, Level 4/5 progression.`);
  }
  if (!gate.excellenceLayer?.length) {
    failures.push(`${gateId} does not document syllabus-plus excellence layer.`);
  }
  for (const group of ["primarySources", "supportSources", "assessmentSources"]) {
    if (!gate[group]?.length) {
      failures.push(`${gateId} has no ${group}.`);
    }
    for (const ref of gate[group] ?? []) {
      if (!fs.existsSync(path.join(root, ref.relative_path))) {
        failures.push(`${gateId} references missing source: ${ref.relative_path}`);
      }
    }
  }
}

for (const file of actualFiles) {
  if (!manifestFiles.has(file)) {
    failures.push(`Nated_6 file is not classified in manifest: ${file}`);
  }
}

for (const entry of nated6Data.manifest) {
  if (!actualFiles.includes(entry.relativePath)) {
    failures.push(`Manifest references a missing Nated_6 file: ${entry.relativePath}`);
  }
  for (const field of ["hash", "reproducibilityStatus", "severity", "artifactIds", "promotedGateIds"]) {
    if (typeof entry[field] === "undefined") {
      failures.push(`Manifest entry is missing reproducibility field ${field}: ${entry.relativePath}`);
    }
  }
  if ((entry.promotedGateIds ?? []).length > 0 && entry.severity === "critical") {
    failures.push(`Promoted Nated_6 source is not reproducible: ${entry.relativePath}`);
  }
}

const artifacts = [
  "public/nated6/learner-gates.html",
  "public/nated6/Nated_6_Lecturer_Gate_Pack.docx",
  "public/nated6/nated6-content-manifest.md",
  "public/nated6/nated6-critic-loop.md",
  "public/nated6/nated6-exam-mastery-outline.md",
  "docs/Nated_6_Lecturer_Gate_Pack.docx",
  "docs/nated6-content-manifest.md",
  "docs/nated6-critic-loop.md",
  "docs/nated6-exam-mastery-outline.md",
];

for (const artifact of artifacts) {
  if (!fs.existsSync(path.join(root, artifact))) {
    failures.push(`Missing generated Nated_6 artifact: ${artifact}`);
  }
}

const n6Intervention = fs.readFileSync(path.join(root, "src", "lib", "n6Intervention.ts"), "utf8");
const contentRegistry = fs.readFileSync(path.join(root, "src", "lib", "contentRegistry.ts"), "utf8");
const presets = fs.readFileSync(path.join(root, "src", "lib", "assessmentCodePresets.ts"), "utf8");

for (const [text, token, label] of [
  [n6Intervention, "...buildNated6GateAssessments(nated6Gates)", "Nated_6 gates are not appended to the live N6 assessment flow."],
  [n6Intervention, "requiresCompletionOf: [previousGate]", "Nated_6 gates do not carry progression prerequisites."],
  [n6Intervention, "evidenceRequired: gate.evidence", "Nated_6 lecturer evidence is not exposed on live assessments."],
  [n6Intervention, "buildNated6QuestionBank(gate)", "Nated_6 source-led gates must build a source-reflective question bank instead of a fixed short quiz."],
  [n6Intervention, "Which DOCX-derived source clue", "Nated_6 question bank must reflect DOCX-derived source cues."],
  [n6Intervention, "distributeMarks(questions.length", "Nated_6 source-led marks must distribute across the generated question bank."],
  [n6Intervention, "module-level diagnostic sample", "Nated_6 source-led gates must not imply that a short online gate proves whole-module source coverage."],
  [n6Intervention, "Online question count checks the rendered gate only", "Nated_6 source-led gates must separate rendered question count from broad source-pack coverage."],
  [contentRegistry, "...nated6AssessmentResourcePlans", "Nated_6 gates are not registered in resource plans."],
  [contentRegistry, "...nated6AssessmentEvidencePlans", "Nated_6 gates are not registered in evidence plans."],
  [presets, "...nated6SourceLedPresets", "Nated_6 gates are not registered in admin assessment presets."],
]) {
  if (!text.includes(token)) {
    failures.push(label);
  }
}

if (failures.length) {
  console.error("Nated_6 content contract failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Nated_6 content contract passed: ${nated6Data.gates.length} gates, ${nated6Data.manifest.length} classified files.`);
