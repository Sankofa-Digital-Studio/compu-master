import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const read = (relativePath) => readFileSync(join(root, relativePath), "utf8");
const dashboard = read("src/app/dashboard/page.tsx");
const students = read("src/app/students/page.tsx");
const loader = read("src/components/SankofaLoader.tsx");
const accordion = read("src/components/ExpandableSection.tsx");
const studentsRoute = read("src/app/api/intervention/students/route.ts");
const failures = [];

const taskListIndex = dashboard.indexOf('id="dashboard-tasks"');
const curriculumIndex = dashboard.indexOf('title="N5 curriculum pathway"');
if (taskListIndex < 0 || curriculumIndex < 0 || taskListIndex >= curriculumIndex) {
  failures.push("dashboard: task list must appear before the secondary N5 curriculum pathway.");
}
if (!dashboard.includes('Welcome back, {studentName || "learner"}.')) {
  failures.push("dashboard: locked learners must receive a personal welcome.");
}
if (!dashboard.includes('aria-label="Secondary learning tools"')) {
  failures.push("dashboard: secondary tools must be explicitly labelled after primary actions.");
}
if (!students.includes('border-amber-500/45 bg-[#201608]') || !students.includes('text-amber-100')) {
  failures.push("students: selected-path notice must retain high-contrast Sankofa styling.");
}
if (!loader.includes('sankofa-loader__fill') || !loader.includes('sankofa-loader__bar')) {
  failures.push("loader: Sankofa mark fill and progress bar must remain present.");
}
if (!accordion.includes('open={open}')) {
  failures.push("accordion: rendered open state must follow its interactive state.");
}

if (!students.includes('setOpenProfileCluster(null);') || !students.includes('onOpenItemChange={setOpenProfileCluster}')) {
  failures.push("students: selecting a profile must close all profile accordions.");
}
if (!students.includes('Search first or last name') || !students.includes('Last name') || !students.includes('First name') || !students.includes('A–Z')) {
  failures.push("students: profile discovery must offer search and explicit first/last-name A-Z or Z-A sorting.");
}
if (!students.includes('window.setTimeout(() => setToastMessage(""), 2000)')) {
  failures.push("students: access notifications must auto-close after two seconds.");
}
if (!students.includes('selectedProfileUsesPassphrase') || !students.includes('autoComplete={selectedProfileUsesPassphrase ? "current-password" : "one-time-code"}')) {
  failures.push("students: configured profiles must request the saved passphrase rather than a lecturer code.");
}
if (!studentsRoute.includes('passphraseConfigured: getStudentPassphraseStatus') || !studentsRoute.includes('map(withPassphraseStatus)')) {
  failures.push("student API: profile credential status must be supplied without exposing any credential value.");
}
if (failures.length) {
  console.error("Learner experience regression contract failed:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log("Learner experience regression contract passed.");
