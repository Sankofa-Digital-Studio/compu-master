import fs from "node:fs";
import nated5Data from "../src/data/nated5GateSnippets.json" with { type: "json" };
import nated6Data from "../src/data/nated6GateSnippets.json" with { type: "json" };
import catData from "../src/data/catGateSnippets.json" with { type: "json" };

const failures = [];

function checkManifest(subject, data) {
  for (const entry of data.manifest) {
    for (const field of ["hash", "reproducibilityStatus", "severity", "artifactIds", "promotedGateIds"]) {
      if (typeof entry[field] === "undefined") {
        failures.push(`${subject} manifest entry missing ${field}: ${entry.relativePath}`);
      }
    }
    if ((entry.promotedGateIds ?? []).length > 0) {
      if (!entry.hash) {
        failures.push(`${subject} promoted source has no hash: ${entry.relativePath}`);
      }
      if (!entry.artifactIds?.length) {
        failures.push(`${subject} promoted source has no generated artifact linkage: ${entry.relativePath}`);
      }
      if (entry.severity === "critical") {
        failures.push(`${subject} promoted source is critical: ${entry.relativePath}`);
      }
    }
  }
}

checkManifest("Nated_5", nated5Data);
checkManifest("Nated_6", nated6Data);
checkManifest("CAT", catData);

if ((nated5Data.topic5StagedSources ?? []).length !== 0) {
  failures.push("Nated_5 Topic 5 still has staged sources after completion bundle.");
}

for (const gateId of [
  "topic5-human-impact-discussion",
  "topic5-cybercriminal-methods",
  "topic5-cybercrime-types",
  "topic5-effects-prevention",
  "topic5-ethics-decisions",
]) {
  if (!nated5Data.gates.some((gate) => gate.id === gateId)) {
    failures.push(`Missing promoted Topic 5 gate: ${gateId}`);
  }
}

const contentAudit = fs.readFileSync("src/lib/contentAudit.ts", "utf8");
const adminPage = fs.readFileSync("src/app/admin/page.tsx", "utf8");

for (const token of [
  "sourceLedGateReadiness",
  "sourceClassified",
  "sourceReproducible",
  "docxContractReady",
  "mobileA11yCovered",
  "catGates",
]) {
  if (!contentAudit.includes(token)) {
    failures.push(`contentAudit is missing source-led readiness field: ${token}`);
  }
}

for (const token of ["Source-Led Gate Readiness", "sourceLedReadiness", "Needs Cypress"]) {
  if (!adminPage.includes(token)) {
    failures.push(`admin content dashboard is missing readiness UI token: ${token}`);
  }
}

if (failures.length) {
  console.error("Source-led readiness contract failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("Source-led readiness contract passed.");
