import fs from "node:fs";
import path from "node:path";
import nated5Data from "../src/data/nated5GateSnippets.json" with { type: "json" };

const root = process.cwd();
const nated5Root = path.join(root, "theory_and_guides", "Nated", "Nated_5");
const publicBulkRoot = path.join(root, "public", "n5-source");
const failures = [];
const warnings = [];
const externalEvidence = nated5Data.externalPrimaryEvidence ?? [];
const stagedTopic5Sources = nated5Data.topic5StagedSources ?? [];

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

const actualFiles = walkFiles(nated5Root)
  .map((file) => path.relative(nated5Root, file).split(path.sep).join("/"))
  .filter(Boolean);
const manifestFiles = new Set(nated5Data.manifest.map((item) => item.relativePath));
const stagedTopic5Files = new Set(
  stagedTopic5Sources.flatMap((group) =>
    (group.sources ?? [])
      .map((item) =>
        item.relative_path?.startsWith("theory_and_guides/Nated/Nated_5/")
          ? item.relative_path.slice("theory_and_guides/Nated/Nated_5/".length)
          : null
      )
      .filter(Boolean)
  )
);
const snippetEvidenceFileNames = new Set(
  externalEvidence
    .filter((item) => item.snippetUsed)
    .map((item) => path.basename(item.relativePath))
);

for (const file of actualFiles) {
  if (file.startsWith("Text_Book/Topic_4/") && snippetEvidenceFileNames.has(path.basename(file))) {
    manifestFiles.add(file);
  }
}

for (const file of actualFiles) {
  if (!manifestFiles.has(file)) {
    failures.push(`Nated_5 file is not classified in manifest: ${file}`);
  }
}

for (const entry of nated5Data.manifest) {
  if (!actualFiles.includes(entry.relativePath)) {
    failures.push(`Manifest references a missing Nated_5 file: ${entry.relativePath}`);
  }
  if (!["primary", "support", "assessment", "data", "archive", "exclude"].includes(entry.classification)) {
    failures.push(`Invalid classification for ${entry.relativePath}: ${entry.classification}`);
  }
  for (const field of ["hash", "reproducibilityStatus", "severity", "artifactIds", "promotedGateIds"]) {
    if (typeof entry[field] === "undefined") {
      failures.push(`Manifest entry is missing reproducibility field ${field}: ${entry.relativePath}`);
    }
  }
  if ((entry.promotedGateIds ?? []).length > 0 && entry.severity === "critical") {
    failures.push(`Promoted source is not reproducible: ${entry.relativePath}`);
  }
}

for (const file of actualFiles.filter((item) => item.startsWith("Text_Book/Topic_5/"))) {
  const liveGateUsesFile = nated5Data.gates.some((gate) =>
    ["primarySources", "supportSources", "assessmentSources"].some((group) =>
      (gate[group] ?? []).some((source) => source.relative_path?.endsWith(file))
    )
  );
  if (!liveGateUsesFile && !stagedTopic5Files.has(file)) {
    failures.push(`Topic 5 file is neither live nor staged: ${file}`);
  }
}

for (const group of stagedTopic5Sources) {
  if (group.readiness !== "warning") {
    failures.push(`Staged Topic 5 group must remain warning-only until release: ${group.id}`);
  }
  if (!group.warning || !(group.sources ?? []).length) {
    failures.push(`Staged Topic 5 group is incomplete: ${group.id}`);
  }
  for (const missingSource of group.missingSources ?? []) {
    warnings.push(`Staged Topic 5 source is not ready yet: ${missingSource}`);
  }
  warnings.push(`Topic 5 staged warning: ${group.section} - ${group.title}`);
}

if (stagedTopic5Sources.length > 0) {
  failures.push("Topic 5 still contains staged warning groups after completion bundle.");
}

const requiredGateIds = [
  "topic1-section1",
  "topic1-section2",
  "topic1-section3",
  "topic1-section4",
  "topic1-section5",
  "topic1-section6",
  "topic1-section7",
  "topic1-section8",
  "topic1-mastery",
  "topic2-section1a",
  "topic2-section1b",
  "topic2-section2",
  "topic2-mastery",
  "topic4-section1a",
  "topic4-section1b",
  "topic4-section1c",
  "topic4-section2a",
  "topic4-section2b",
  "topic4-section2c",
  "topic4-section3a",
  "topic4-section3b",
  "topic4-section4",
  "topic4-mastery",
  "topic5-emerging-tech",
  "topic5-ict-impact",
  "topic5-human-impact-discussion",
  "topic5-cybercriminal-methods",
  "topic5-cybercrime-types",
  "topic5-effects-prevention",
  "topic5-ethics-decisions",
];

for (const gateId of requiredGateIds) {
  const gate = nated5Data.gates.find((item) => item.id === gateId);
  if (!gate) {
    failures.push(`Missing gate: ${gateId}`);
    continue;
  }
  for (const field of [
    "syllabusFocus",
    "learnerTask",
    "lecturerAssessment",
    "leakCode",
  ]) {
    if (!gate[field]) {
      failures.push(`${gateId} is missing ${field}`);
    }
  }
  if (!gate.primarySources.length) {
    failures.push(`${gateId} has no primary source`);
  }
  if (!gate.primarySnippet.length) {
    failures.push(`${gateId} has no extracted source snippet`);
  }
  if (gate.progression.length !== 3 || !gate.progression.join(" ").includes("ELIM 15")) {
    failures.push(`${gateId} does not carry the required ELIM progression`);
  }
  if (!gate.evidence.length) {
    failures.push(`${gateId} has no lecturer-markable evidence`);
  }
}

const publicArtifacts = [
  "public/nated5/learner-gates.html",
  "public/nated5/Nated_5_Lecturer_Gate_Pack.docx",
  "public/nated5/nated5-content-manifest.md",
  "public/nated5/nated5-critic-loop.md",
  "public/nated5/nated5-exam-mastery-outline.md",
  "docs/Nated_5_Lecturer_Gate_Pack.docx",
  "docs/nated5-content-manifest.md",
  "docs/nated5-critic-loop.md",
  "docs/nated5-exam-mastery-outline.md",
];

const requiredExternalTopic4 = [
  "CPN5_Topic4_Section1A_Internet_Applications_and_Plugins_CBT_Guide.docx",
  "CPN5_Topic4_Section1A1_Worked_Examples_Internet_Applications_Plugins_CBT_Guide.docx",
  "CPN5_Topic4_Section1A2_Internet_Applications_Plugins_Challenge_Test_30_Marks_FRESH.docx",
  "CPN5_Topic4_Section1B_Internet_Applications_and_Plugins_CBT_Guide.docx",
  "CPN5_Topic4_Section1C2_Social_Platforms_Multimedia_Challenge_Test_30_Marks_MICROBATCH1.docx",
  "CPN5_Topic4_Section2A_Internet_Service_Technologies_CBT_Guide_MICROBATCH1.docx",
  "CPN5_Topic4_Section2A1_Worked_Examples_Internet_Service_Technologies_MICROBATCH1.docx",
  "CPN5_Topic4_Section2A2_Internet_Service_Technologies_Challenge_Test_35_Marks_MB2.docx",
  "CPN5_Topic4_Section2B_Website_Types_Static_Dynamic_CBT_Guide_MB2.docx",
  "CPN5_Topic4_Section2B1_Worked_Examples_Website_Type_Classification_MB2.docx",
  "CPN5_Topic4_Section2B2_Website_Types_Static_Dynamic_Challenge_40_Marks_MB3_NEW.docx",
  "CPN5_Topic4_Section2C_Location_Mobile_Ecommerce_CBT_Guide_MB3_NEW.docx",
  "CPN5_Topic4_Section2C1_Worked_Examples_Location_Mobile_Ecommerce_MB3_NEW.docx",
  "CPN5_Topic4_Section2C2_Location_Mobile_Ecommerce_Challenge_40_Marks_MB4_FRESH.docx",
  "CPN5_Topic4_Section3A_Sources_of_Information_Internet_CBT_Guide_MB4_FRESH.docx",
  "CPN5_Topic4_Section3A1_Worked_Examples_Internet_Information_Sources_MB4_FRESH.docx",
  "CPN5_T4_3A2_InfoSources_Challenge_SAFEFILE_20260510A.docx",
  "CPN5_T4_3B_Search_Evaluation_Guide_SAFEFILE_20260510A.docx",
  "CPN5_T4_3B1_Search_Evaluation_Worked_SAFEFILE_20260510A.docx",
  "CPN5_T4_3B2_SearchEval_Challenge_SAFEFILE_20260510B.docx",
  "CPN5_T4_Section4_Consolidation_SAFEFILE_20260510B.docx",
  "CPN5_T4_Mastery150_SAFEFILE_20260510B.docx",
];

for (const fileName of requiredExternalTopic4) {
  const evidence = externalEvidence.find((item) => item.relativePath.endsWith(`/${fileName}`));
  if (!evidence) {
    failures.push(`Missing external Topic 4 primary evidence: ${fileName}`);
    continue;
  }
  if (!fs.existsSync(evidence.sourcePath)) {
    if (evidence.snippetUsed && evidence.relativePath.startsWith("external/")) {
      warnings.push(
        `External Topic 4 original source is not local; retained snippet evidence: ${evidence.relativePath}`
      );
    } else {
      failures.push(`External Topic 4 source path is missing: ${evidence.sourcePath}`);
    }
  }
  if (!evidence.snippetUsed) {
    failures.push(`External Topic 4 source was not snippet-processed: ${fileName}`);
  }
}

for (const artifact of publicArtifacts) {
  if (!fs.existsSync(path.join(root, artifact))) {
    failures.push(`Missing generated artifact: ${artifact}`);
  }
}

const appPage = fs.readFileSync(path.join(root, "src", "app", "n5-gates", "page.tsx"), "utf8");
const n5Intervention = fs.readFileSync(path.join(root, "src", "lib", "n5Intervention.ts"), "utf8");
const taskCatalog = fs.readFileSync(path.join(root, "src", "lib", "topicTaskCatalog.ts"), "utf8");
const presets = fs.readFileSync(path.join(root, "src", "lib", "assessmentCodePresets.ts"), "utf8");
const contentRegistry = fs.readFileSync(path.join(root, "src", "lib", "contentRegistry.ts"), "utf8");
if (appPage.includes("/n5-source") || appPage.includes("sourceHref")) {
  failures.push("The N5 gate page still references the old bulk /n5-source flow.");
}

const liveFlowInvariants = [
  [n5Intervention, "...buildNated5GateAssessments(nated5Gates)", "Nated_5 gates are not appended to the live N5 assessment flow."],
  [n5Intervention, "requiresCompletionOf: previousGate ? [previousGate.id] : [\"gate-01\"]", "Nated_5 gates do not carry learner progression prerequisites."],
  [n5Intervention, "evidenceRequired: gate.evidence", "Nated_5 lecturer evidence is not exposed on live assessments."],
  [n5Intervention, "leak: gateLeak", "Nated_5 leak identifiers are not wired into live scoring questions."],
  [n5Intervention, "buildNated5QuestionBank(gate)", "Nated_5 source-led gates must build a source-reflective question bank instead of a fixed short quiz."],
  [n5Intervention, "Which DOCX-derived source clue", "Nated_5 question bank must reflect DOCX-derived source cues."],
  [n5Intervention, "distributeMarks(questions.length", "Nated_5 source-led marks must distribute across the generated question bank."],
  [n5Intervention, "section-level diagnostic sample", "Nated_5 source-led gates must not imply that a short online gate proves whole-topic DOCX coverage."],
  [n5Intervention, "Online question count checks the rendered gate only", "Nated_5 source-led gates must separate rendered question count from broad source-pack coverage."],
  [taskCatalog, "...buildNated5TopicTaskEntries()", "Nated_5 gates are not registered in the topic task catalog."],
  [presets, "...nated5SourceLedPresets", "Nated_5 gates are not registered in admin assessment presets."],
  [contentRegistry, "nated5AssessmentResourcePlans", "Nated_5 gates are not registered in the resource/evidence audit."],
];

for (const [text, token, label] of liveFlowInvariants) {
  if (!text.includes(token)) {
    failures.push(label);
  }
}

if (fs.existsSync(publicBulkRoot)) {
  failures.push("Obsolete public/n5-source bulk source copy still exists.");
}

if (failures.length) {
  console.error("Nated_5 content contract failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `Nated_5 content contract passed: ${nated5Data.gates.length} gates, ${nated5Data.manifest.length} classified files, ${externalEvidence.length} external Topic 4 evidence files.`
);
for (const warning of warnings) {
  console.warn(`Warning: ${warning}`);
}
