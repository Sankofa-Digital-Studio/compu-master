import fs from "node:fs";
import path from "node:path";
import nated5Data from "../src/data/nated5GateSnippets.json" with { type: "json" };
import { isTransientContentPath } from "./content-source-policy.mjs";

const root = process.cwd();
const nated5Root = path.join(root, "theory_and_guides", "Nated", "Nated_5");
const failures = [];
const warnings = [];
const externalEvidence = nated5Data.externalPrimaryEvidence ?? [];
const stagedTopic5Sources = nated5Data.topic5StagedSources ?? [];

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkFiles(full) : [full];
  });
}

const actualFiles = walkFiles(nated5Root)
  .filter((file) => !isTransientContentPath(file))
  .map((file) => path.relative(nated5Root, file).split(path.sep).join("/"))
  .filter(Boolean);
const manifestFiles = new Set(nated5Data.manifest.map((item) => item.relativePath));
const stagedTopic5Files = new Set(stagedTopic5Sources.flatMap((group) =>
  (group.sources ?? []).map((item) => item.relative_path?.startsWith("theory_and_guides/Nated/Nated_5/")
    ? item.relative_path.slice("theory_and_guides/Nated/Nated_5/".length) : null).filter(Boolean)
));
const snippetEvidenceFileNames = new Set(externalEvidence.filter((item) => item.snippetUsed).map((item) => path.basename(item.relativePath)));
for (const file of actualFiles) {
  if (file.startsWith("Text_Book/Topic_4/") && snippetEvidenceFileNames.has(path.basename(file))) manifestFiles.add(file);
  if (!manifestFiles.has(file)) failures.push(`Nated_5 file is not classified in manifest: ${file}`);
}

for (const entry of nated5Data.manifest) {
  if (!actualFiles.includes(entry.relativePath)) failures.push(`Manifest references a missing Nated_5 file: ${entry.relativePath}`);
  if (!["primary", "support", "assessment", "data", "archive", "exclude"].includes(entry.classification)) failures.push(`Invalid classification for ${entry.relativePath}: ${entry.classification}`);
  for (const field of ["hash", "reproducibilityStatus", "severity", "artifactIds", "promotedGateIds"]) {
    if (typeof entry[field] === "undefined") failures.push(`Manifest entry is missing ${field}: ${entry.relativePath}`);
  }
  if ((entry.promotedGateIds ?? []).length > 0 && (!entry.hash || entry.severity === "critical")) failures.push(`Promoted source is not reproducible: ${entry.relativePath}`);
}

for (const file of actualFiles.filter((item) => item.startsWith("Text_Book/Topic_5/"))) {
  const live = nated5Data.gates.some((gate) => ["primarySources", "supportSources", "assessmentSources"].some((group) => (gate[group] ?? []).some((source) => source.relative_path?.endsWith(file))));
  if (!live && !stagedTopic5Files.has(file)) failures.push(`Topic 5 file is neither live nor staged: ${file}`);
}
for (const group of stagedTopic5Sources) {
  if (group.readiness !== "warning" || !group.warning || !(group.sources ?? []).length) failures.push(`Staged Topic 5 group is incomplete: ${group.id}`);
  warnings.push(`Topic 5 staged warning: ${group.section} - ${group.title}`);
}
if (stagedTopic5Sources.length > 0) failures.push("Topic 5 still contains staged warning groups after completion bundle.");

const requiredGateIds = [
  "topic1-section1", "topic1-section2", "topic1-section3", "topic1-section4", "topic1-section5", "topic1-section6", "topic1-section7", "topic1-section8", "topic1-mastery",
  "topic2-section1a", "topic2-section1b", "topic2-section2", "topic2-mastery",
  "topic4-section1a", "topic4-section1b", "topic4-section1c", "topic4-section2a", "topic4-section2b", "topic4-section2c", "topic4-section3a", "topic4-section3b", "topic4-section4", "topic4-mastery",
  "topic5-emerging-tech", "topic5-ict-impact", "topic5-human-impact-discussion", "topic5-cybercriminal-methods", "topic5-cybercrime-types", "topic5-effects-prevention", "topic5-ethics-decisions",
];
const expectedProgression = ["Guided recovery:", "Supported application:", "Independent exam proof:"];
for (const gateId of requiredGateIds) {
  const gate = nated5Data.gates.find((item) => item.id === gateId);
  if (!gate) { failures.push(`Missing gate: ${gateId}`); continue; }
  for (const field of ["syllabusFocus", "learnerTask", "lecturerAssessment", "leakCode"]) if (!gate[field]) failures.push(`${gateId} is missing ${field}`);
  if (!gate.primarySources.length || !gate.primarySnippet.length) failures.push(`${gateId} lacks primary source evidence.`);
  if (gate.progression?.length !== 3 || !expectedProgression.every((prefix, index) => gate.progression[index]?.startsWith(prefix))) failures.push(`${gateId} does not carry NATED guided-to-independent progression.`);
  if (/\b(?:ELIM|IED)\b/.test(gate.progression.join(" "))) failures.push(`${gateId} incorrectly uses NSC-only progression labels.`);
  if (!gate.evidence.length) failures.push(`${gateId} has no lecturer-markable evidence.`);
  if (gate.releaseState === "ready" && (gate.missingSources ?? []).length) failures.push(`${gateId} is ready with missing sources.`);
  if (gate.releaseState === "staged" && !(gate.missingSources ?? []).length) failures.push(`${gateId} is staged without missing sources.`);
}


for (const evidence of externalEvidence) {
  if (evidence.sourcePath) failures.push(`External evidence leaks a workstation path: ${evidence.relativePath}`);
  if (evidence.sourceOrigin !== "external" || evidence.sourceLocatorId !== evidence.relativePath) failures.push(`External evidence lacks a stable locator: ${evidence.relativePath}`);
  const stagedOnly = (evidence.promotedGateIds ?? []).every((gateId) => nated5Data.gates.find((gate) => gate.id === gateId)?.releaseState === "staged");
  if ((!evidence.hash && !stagedOnly) || !evidence.snippetUsed) failures.push(`Live external evidence is not reproducible: ${evidence.relativePath}`);
}
if (/[A-Za-z]:[\\/]/.test(JSON.stringify(nated5Data))) failures.push("Nated_5 JSON contains an absolute Windows path.");

for (const artifact of [
  "public/nated5/learner-gates.html", "public/nated5/Nated_5_Lecturer_Gate_Pack.docx", "public/nated5/nated5-content-manifest.md", "public/nated5/nated5-critic-loop.md", "public/nated5/nated5-exam-mastery-outline.md",
  "docs/Nated_5_Lecturer_Gate_Pack.docx", "docs/nated5-content-manifest.md", "docs/nated5-critic-loop.md", "docs/nated5-exam-mastery-outline.md",
]) if (!fs.existsSync(path.join(root, artifact))) failures.push(`Missing generated Nated_5 artifact: ${artifact}`);

const intervention = fs.readFileSync(path.join(root, "src", "lib", "n5Intervention.ts"), "utf8");
const catalog = fs.readFileSync(path.join(root, "src", "lib", "topicTaskCatalog.ts"), "utf8");
const page = fs.readFileSync(path.join(root, "src", "app", "n5-gates", "page.tsx"), "utf8");
for (const [text, token, label] of [
  [intervention, "buildNated5GateAssessments(nated5ReadyGates)", "Staged N5 gates can leak into assessments."],
  [catalog, "return nated5ReadyGates.map", "Staged N5 gates can leak into the task catalog."],
  [page, "nated5ReadyGates.filter", "Staged N5 gates can leak into the learner page."],
]) if (!text.includes(token)) failures.push(label);

for (const warning of warnings) console.warn(`WARNING: ${warning}`);
if (failures.length) {
  console.error("Nated_5 content contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`Nated_5 content contract passed: ${nated5Data.gates.length} gates, ${nated5Data.manifest.length} classified local files, ${externalEvidence.length} external evidence records.`);
