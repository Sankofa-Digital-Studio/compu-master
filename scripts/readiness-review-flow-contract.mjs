import { readFileSync } from "node:fs";
import { join } from "node:path";

const page = readFileSync(join(process.cwd(), "src", "app", "page.tsx"), "utf8");
const required = [
  "showReadinessReview",
  "openReadinessSection",
  "current === section.id ? null : section.id",
  'aria-expanded={isOpen}',
  "setShowReadinessReview(true)",
  "confirmReadinessAndOpenStudentAccess",
  "Readiness selection summary",
  "Cancel and change",
  "Confirm and open Student Access",
  "Review selections and open Student Access",
  "{readinessMapComplete ? (",
  'className="mt-6 border-t border-amber-400/20 pt-5"',
];
const failures = required
  .filter((token) => !page.includes(token))
  .map((token) => "Missing readiness review flow token: " + token);

const reviewIndex = page.indexOf("Readiness selection summary");
const redirectIndex = page.indexOf("window.location.href = buildStudentAccessHref", page.indexOf("confirmReadinessAndOpenStudentAccess"));
if (reviewIndex < 0 || redirectIndex < 0) {
  failures.push("Readiness review must precede the Student Access redirect flow.");
}
if (failures.length) {
  console.error("Readiness review flow contract failed:");
  failures.forEach((failure) => console.error("- " + failure));
  process.exit(1);
}
console.log("Readiness review flow contract passed.");