import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const dashboardPath = join(root, "src", "app", "dashboard", "page.tsx");
const curriculumPath = join(root, "src", "lib", "n5PracticalCurriculum.ts");
const packagePath = join(root, "package.json");
const dashboard = readFileSync(dashboardPath, "utf8");
const curriculum = readFileSync(curriculumPath, "utf8");
const pkg = JSON.parse(readFileSync(packagePath, "utf8"));

const requiredDashboardTokens = [
  "Sankofa N5 Practical Curriculum Pathway",
  "Curriculum Pathway: class teaches, LMS traces and remediates",
  "Current class focus",
  "Reasoning and proof",
  "LMS extension and remediation",
  "Proof task:",
  "Skill-transfer target:",
  "Risk Tag",
  "Next action coach",
  "dashboard-marks-priority",
  "Priority Marks Snapshot",
  "dashboard-leaks",
  "Leak Report",
  "Priority / Leak Areas",
  "MobilePriorityPanel",
  "topLeaks",
  "microCoach",
  "riskTag",
  "focusedLearningPath",
  "n5CurriculumFocus.lmsExtensionTask",
  "n5CurriculumFocus.remediationRule",
  "n5CurriculumFocus.n6TransferLink",
];

const requiredCurriculumTokens = [
  "getN5CurriculumCurrentFocus",
  "getN5CurriculumTotals",
  "getN5ProofTaskModelsForSession",
  "n5ProofTaskModels",
];

const failures = [];
for (const token of requiredDashboardTokens) {
  if (!dashboard.includes(token)) failures.push(`Dashboard pathway missing token: ${token}`);
}
for (const token of requiredCurriculumTokens) {
  if (!curriculum.includes(token)) failures.push(`Curriculum pathway missing token: ${token}`);
}
if (dashboard.includes("N6 transfer link:")) {
  failures.push("Dashboard must use learner-friendly Skill-transfer target wording, not raw N6 transfer link wording.");
}
if (dashboard.includes("Â·") || dashboard.includes("â€¢")) {
  failures.push("Dashboard contains mojibake bullets that reduce user-facing polish.");
}
if (pkg.scripts["test:n5-dashboard-pathway"] !== "node scripts/n5-dashboard-pathway-contract.mjs") {
  failures.push("package.json must expose test:n5-dashboard-pathway.");
}
if (failures.length) {
  console.error("N5 dashboard pathway contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("N5 dashboard pathway contract passed: current focus, LMS task, top leaks, marks risk, remediation, and transfer target are surfaced.");


