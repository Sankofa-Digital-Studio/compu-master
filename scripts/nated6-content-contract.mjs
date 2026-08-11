import fs from "node:fs";
import path from "node:path";
import nated6Data from "../src/data/nated6GateSnippets.json" with { type: "json" };
import { isTransientContentPath } from "./content-source-policy.mjs";

const root = process.cwd();
const failures = [];
const warnings = [];
const textbookRoot = path.join(root, "theory_and_guides", "Nated", "Nated_6", "Text_Book");

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkFiles(full) : [full];
  });
}

const actualFiles = walkFiles(textbookRoot)
  .filter((file) => !isTransientContentPath(file))
  .map((file) => path.relative(root, file).split(path.sep).join("/"));
const manifestFiles = new Set(nated6Data.manifest.map((item) => item.relativePath));
const expectedProgression = ["Guided recovery:", "Supported application:", "Independent exam proof:"];

for (const gateId of ["n6-module2-source", "n6-module3-answer-engine", "n6-module4-command-sim", "n6-module5-security"]) {
  const gate = nated6Data.gates.find((item) => item.id === gateId);
  if (!gate) {
    failures.push(`Missing Nated_6 gate: ${gateId}`);
    continue;
  }
  for (const field of ["integrationFocus", "learnerTask", "lecturerAssessment", "leakCode"]) {
    if (!gate[field]) failures.push(`${gateId} is missing ${field}`);
  }
  if (!gate.evidence?.length) failures.push(`${gateId} has no lecturer-markable evidence.`);
  if (gate.progression?.length !== 3 || !expectedProgression.every((prefix, index) => gate.progression[index]?.startsWith(prefix))) {
    failures.push(`${gateId} does not carry the NATED guided-to-independent progression.`);
  }
  if (/\b(?:ELIM|IED)\b/.test(gate.progression.join(" "))) failures.push(`${gateId} incorrectly uses NSC-only progression labels.`);
  if (!gate.excellenceLayer?.length) failures.push(`${gateId} does not document syllabus-plus excellence layer.`);

  const refs = ["primarySources", "supportSources", "assessmentSources"].flatMap((group) => {
    if (!gate[group]?.length) failures.push(`${gateId} has no ${group}.`);
    return gate[group] ?? [];
  });
  const missingRefs = refs.filter((ref) => !fs.existsSync(path.join(root, ref.relative_path))).map((ref) => ref.relative_path).sort();
  const declaredMissing = [...(gate.missingSources ?? [])].sort();
  if (gate.releaseState === "ready" && missingRefs.length) failures.push(`${gateId} is ready but references ${missingRefs.length} missing sources.`);
  if (gate.releaseState === "staged") {
    if (!missingRefs.length) failures.push(`${gateId} is staged without a missing-source reason.`);
    if (JSON.stringify(missingRefs) !== JSON.stringify(declaredMissing)) failures.push(`${gateId} missingSources does not match the filesystem.`);
    warnings.push(`${gateId} remains staged pending ${missingRefs.length} source files.`);
  }
}

for (const file of actualFiles) {
  if (!manifestFiles.has(file)) failures.push(`Nated_6 file is not classified in manifest: ${file}`);
}

for (const entry of nated6Data.manifest) {
  for (const field of ["hash", "reproducibilityStatus", "severity", "artifactIds", "promotedGateIds"]) {
    if (typeof entry[field] === "undefined") failures.push(`Manifest entry is missing ${field}: ${entry.relativePath}`);
  }
  const exists = fs.existsSync(path.join(root, entry.relativePath));
  if (entry.reproducibilityStatus === "local_verified" && (!exists || !entry.hash)) failures.push(`Verified manifest source is not reproducible: ${entry.relativePath}`);
  if (entry.reproducibilityStatus === "missing" && (exists || entry.hash)) failures.push(`Missing manifest source carries contradictory evidence: ${entry.relativePath}`);
  if ((entry.promotedGateIds ?? []).length && entry.severity === "critical") failures.push(`Promoted Nated_6 source is critical: ${entry.relativePath}`);
}

for (const artifact of [
  "public/nated6/learner-gates.html", "public/nated6/Nated_6_Lecturer_Gate_Pack.docx",
  "public/nated6/nated6-content-manifest.md", "public/nated6/nated6-critic-loop.md",
  "public/nated6/nated6-exam-mastery-outline.md", "docs/Nated_6_Lecturer_Gate_Pack.docx",
  "docs/nated6-content-manifest.md", "docs/nated6-critic-loop.md", "docs/nated6-exam-mastery-outline.md",
]) {
  if (!fs.existsSync(path.join(root, artifact))) failures.push(`Missing generated Nated_6 artifact: ${artifact}`);
}

const n6Intervention = fs.readFileSync(path.join(root, "src", "lib", "n6Intervention.ts"), "utf8");
const contentRegistry = fs.readFileSync(path.join(root, "src", "lib", "contentRegistry.ts"), "utf8");
const presets = fs.readFileSync(path.join(root, "src", "lib", "assessmentCodePresets.ts"), "utf8");
const page = fs.readFileSync(path.join(root, "src", "app", "n6-gates", "page.tsx"), "utf8");

for (const [text, token, label] of [
  [n6Intervention, "...buildNated6GateAssessments(nated6ReadyGates)", "Only verified Nated_6 gates may enter the live assessment flow."],
  [n6Intervention, "requiresCompletionOf: [previousGate]", "Nated_6 gates do not carry progression prerequisites."],
  [n6Intervention, "evidenceRequired: gate.evidence", "Nated_6 lecturer evidence is not exposed on live assessments."],
  [n6Intervention, "buildNated6QuestionBank(gate)", "Nated_6 gates need a source-reflective question bank."],
  [contentRegistry, "...nated6AssessmentResourcePlans", "Nated_6 gates are not registered in resource plans."],
  [contentRegistry, "...nated6AssessmentEvidencePlans", "Nated_6 gates are not registered in evidence plans."],
  [presets, "nated6ReadyGates.map", "Admin presets are not restricted to ready Nated_6 gates."],
  [page, "nated6ReadyGates.map", "The Nated_6 learner page is not restricted to ready gates."],
]) {
  if (!text.includes(token)) failures.push(label);
}

for (const warning of warnings) console.warn(`WARNING: ${warning}`);
if (failures.length) {
  console.error("Nated_6 content contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`Nated_6 content contract passed: ${nated6Data.gates.length} documented gates, ${nated6Data.gates.filter((gate) => gate.releaseState === "ready").length} ready.`);
