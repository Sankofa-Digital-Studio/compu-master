import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const readinessPath = join(root, "src", "lib", "n5AssessmentReadiness.ts");
const dashboardPath = join(root, "src", "app", "dashboard", "page.tsx");
const packagePath = join(root, "package.json");

const readiness = readFileSync(readinessPath, "utf8");
const dashboard = readFileSync(dashboardPath, "utf8");
const pkg = JSON.parse(readFileSync(packagePath, "utf8"));

const requiredReadinessTokens = [
  "N5_INTERNAL_QUALIFICATION_THRESHOLD = 40",
  "assignment_1: 20",
  "test_1: 30",
  "internal_exam: 50",
  "\"qualified\"",
  "\"on_track\"",
  "\"still_possible\"",
  "\"urgent_intervention\"",
  "\"not_yet_qualified\"",
  "evaluateN5AssessmentReadiness",
  "marksNeededInInternalExam",
  "interventionRoute",
  "evidenceRequired",
  "FILE_MGMT",
];

const requiredDashboardTokens = [
  "evaluateN5AssessmentReadiness",
  "dashboard-n5-assessment-readiness",
  "Bundle 5 Assessment Readiness",
  "40% DHET internal threshold",
  "Assignment 20%",
  "Test 1 30%",
  "Internal Exam 50%",
  "n5AssessmentReadiness.label",
  "n5AssessmentReadiness.interventionRoute",
  "n5AssessmentReadiness.marksNeededInInternalExam",
];

const missingReadiness = requiredReadinessTokens.filter((token) => !readiness.includes(token));
const missingDashboard = requiredDashboardTokens.filter((token) => !dashboard.includes(token));

if (readiness.includes("FILE_MANAGEMENT")) {
  throw new Error("Bundle 5 contract failed: stale FILE_MANAGEMENT leak code found; expected FILE_MGMT.");
}

if (missingReadiness.length || missingDashboard.length) {
  throw new Error(
    [
      "Bundle 5 assessment-readiness contract failed.",
      missingReadiness.length ? `Missing readiness tokens: ${missingReadiness.join(", ")}` : "",
      missingDashboard.length ? `Missing dashboard tokens: ${missingDashboard.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n")
  );
}

if (pkg.scripts["test:n5-assessment-readiness"] !== "node scripts/n5-assessment-readiness-contract.mjs") {
  throw new Error("Bundle 5 contract failed: package script test:n5-assessment-readiness is not registered.");
}

console.log("N5 assessment readiness contract passed: threshold, weights, routing, and dashboard panel are present.");
