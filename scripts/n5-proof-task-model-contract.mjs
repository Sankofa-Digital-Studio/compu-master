import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const modelPath = join(root, "src", "lib", "n5PracticalCurriculum.ts");
const packagePath = join(root, "package.json");
const source = readFileSync(modelPath, "utf8");
const pkg = JSON.parse(readFileSync(packagePath, "utf8"));

const requiredTypes = [
  "paper_formula_proof",
  "paper_inspection_checklist",
  "true_false_correction",
  "pbq_practical",
  "timed_execution",
  "final_evidence_upload",
];
const requiredEvidence = [
  "written_reasoning",
  "annotated_inspection",
  "corrected_statement",
  "practical_artifact",
  "timed_log",
  "upload_receipt",
];
const requiredSignals = [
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
const requiredTokens = [
  "export type N5ProofTaskModel",
  "export const n5ProofTaskModels: Record<N5ProofTaskType, N5ProofTaskModel>",
  "getN5ProofTaskModel",
  "getN5ProofTaskModelsForSession",
  "learnerEvidence",
  "lecturerChecks",
  "lmsSignals",
  "passStandard",
  "n6TransferValue",
];

const failures = [];
for (const token of [...requiredTypes, ...requiredEvidence, ...requiredSignals, ...requiredTokens]) {
  if (!source.includes(token)) failures.push(`Missing proof model token: ${token}`);
}
for (const type of requiredTypes) {
  const occurrences = source.split(`type: "${type}"`).length - 1;
  if (occurrences !== 1) failures.push(`Proof task type ${type} must have exactly one model; found ${occurrences}.`);
}
if (pkg.scripts["test:n5-proof-task-model"] !== "node scripts/n5-proof-task-model-contract.mjs") {
  failures.push("package.json must expose test:n5-proof-task-model.");
}
if (failures.length) {
  console.error("N5 proof task model contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("N5 proof task model contract passed: 6 proof types with evidence, checks, LMS signals, and N6 transfer value.");
