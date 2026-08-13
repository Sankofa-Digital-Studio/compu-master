import fs from "node:fs";
import path from "node:path";
import catData from "../src/data/catGateSnippets.json" with { type: "json" };

const root = process.cwd();
const failures = [];
const catRoot = path.join(root, "theory_and_guides", "CAT_NSC");

function walkFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walkFiles(full);
    return [full];
  });
}

const actualFiles = walkFiles(catRoot).map((file) => path.relative(root, file).split(path.sep).join("/"));
const manifestFiles = new Set(catData.manifest.map((item) => item.relativePath));

for (const gateId of ["cat-gate-file-evidence", "cat-gate-theory-pressure"]) {
  const gate = catData.gates.find((item) => item.id === gateId);
  if (!gate) {
    failures.push(`Missing CAT source-led gate: ${gateId}`);
    continue;
  }
  for (const field of ["integrationFocus", "learnerTask", "lecturerAssessment", "leakCode"]) {
    if (!gate[field]) failures.push(`${gateId} is missing ${field}`);
  }
  if (!gate.evidence?.length) failures.push(`${gateId} has no lecturer-markable evidence.`);
  if (gate.progression?.length !== 4 || !gate.progression.join(" ").includes("IED integration task")) {
    failures.push(`${gateId} does not carry Foundation, Guided CAT, NSC exam proof, and IED progression.`);
  }
  if (!gate.simulatorFocus?.length) failures.push(`${gateId} has no guided simulator focus.`);
  for (const group of ["primarySources", "supportSources", "assessmentSources"]) {
    if (!gate[group]?.length) failures.push(`${gateId} has no ${group}.`);
    for (const ref of gate[group] ?? []) {
      if (!fs.existsSync(path.join(root, ref.relative_path))) {
        failures.push(`${gateId} references missing source: ${ref.relative_path}`);
      }
    }
  }
}

for (const file of actualFiles) {
  if (!manifestFiles.has(file)) failures.push(`CAT file is not classified in manifest: ${file}`);
}

for (const entry of catData.manifest) {
  if (!actualFiles.includes(entry.relativePath)) {
    failures.push(`CAT manifest references a missing file: ${entry.relativePath}`);
  }
  for (const field of ["hash", "reproducibilityStatus", "severity", "artifactIds", "promotedGateIds", "paper", "applicationArea"]) {
    if (typeof entry[field] === "undefined") {
      failures.push(`CAT manifest entry missing ${field}: ${entry.relativePath}`);
    }
  }
  if ((entry.promotedGateIds ?? []).length > 0 && entry.severity === "critical") {
    failures.push(`CAT promoted source is critical: ${entry.relativePath}`);
  }
}

const artifacts = [
  "public/cat/learner-gates.html",
  "public/cat/CAT_Lecturer_Gate_Pack.docx",
  "public/cat/cat-content-manifest.md",
  "public/cat/cat-critic-loop.md",
  "docs/CAT_Lecturer_Gate_Pack.docx",
  "docs/cat-content-manifest.md",
  "docs/cat-critic-loop.md",
];

for (const artifact of artifacts) {
  if (!fs.existsSync(path.join(root, artifact))) {
    failures.push(`Missing generated CAT artifact: ${artifact}`);
  }
}

const catIntervention = fs.readFileSync(path.join(root, "src", "lib", "catIntervention.ts"), "utf8");
const contentRegistry = fs.readFileSync(path.join(root, "src", "lib", "contentRegistry.ts"), "utf8");
const presets = fs.readFileSync(path.join(root, "src", "lib", "assessmentCodePresets.ts"), "utf8");
const catRoute = fs.readFileSync(path.join(root, "src", "app", "cat-gates", "page.tsx"), "utf8");

for (const [text, token, label] of [
  [catIntervention, "...buildCatGateAssessments(catGates)", "CAT source-led gates are not appended to the live CAT assessment flow."],
  [catIntervention, "IED integration task", "CAT source-led gates must carry IED integration progression."],
  [catIntervention, "evidenceRequired: gate.evidence", "CAT lecturer evidence is not exposed on live assessments."],
  [contentRegistry, "...catAssessmentResourcePlans", "CAT gates are not registered in resource plans."],
  [contentRegistry, "...catAssessmentEvidencePlans", "CAT gates are not registered in evidence plans."],
  [presets, "...catSourceLedPresets", "CAT source-led gates are not registered in admin assessment presets."],
  [catRoute, "Guided CAT simulator", "CAT guided simulator route is missing."],
  [catRoute, "IED integration task", "CAT simulator route must expose IED progression."],
]) {
  if (!text.includes(token)) failures.push(label);
}

if (failures.length) {
  console.error("CAT content contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`CAT content contract passed: ${catData.gates.length} gates, ${catData.manifest.length} classified files.`);
