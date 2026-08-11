import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const jsonPath = path.join(root, "docs/source-maps/nated5-source-to-skill-matrix.json");
const csvPath = path.join(root, "docs/source-maps/nated5-source-to-skill-matrix.csv");
const packagePath = path.join(root, "package.json");
const source = JSON.parse(fs.readFileSync(path.join(root, "src/data/nated5GateSnippets.json"), "utf8"));
const matrix = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
const csv = fs.readFileSync(csvPath, "utf8");
const packageJson = JSON.parse(fs.readFileSync(packagePath, "utf8"));
const failures = [];

const requiredFields = [
  "level",
  "subject",
  "topic",
  "skill",
  "hardness",
  "assessmentUse",
  "remediationUse",
  "sourcePath",
  "valueJudgement",
  "valueScore",
];

if (!Array.isArray(matrix.rows) || matrix.rows.length < 150) {
  failures.push("Bundle 2 matrix must include the promoted N5 source rows.");
}
if (matrix.gateCount !== source.gates.length) {
  failures.push("Bundle 2 matrix gate count must match N5 gate data.");
}
for (const [index, row] of (matrix.rows ?? []).entries()) {
  for (const field of requiredFields) {
    if (row[field] === undefined || String(row[field]).trim() === "") {
      failures.push(`Row ${index + 1} missing ${field}.`);
    }
  }
  if (!Number.isFinite(row.valueScore) || row.valueScore < 1 || row.valueScore > 5) {
    failures.push(`Row ${index + 1} valueScore must be 1-5.`);
  }
}
const coveredGateIds = new Set(matrix.rows.map((row) => row.gateId));
for (const gate of source.gates) {
  if (!coveredGateIds.has(gate.id)) {
    failures.push(`Gate ${gate.id} has no source-to-skill row.`);
  }
}
for (const requiredHeader of requiredFields) {
  if (!csv.split("\n")[0].includes(requiredHeader)) {
    failures.push(`CSV missing header ${requiredHeader}.`);
  }
}
if (!packageJson.scripts?.["test:nated5-source-skill-map"]) {
  failures.push("package.json must expose test:nated5-source-skill-map.");
}

if (failures.length) {
  console.error("N5 source-to-skill map contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`N5 source-to-skill map contract passed: ${matrix.rows.length} rows, ${coveredGateIds.size} gates.`);