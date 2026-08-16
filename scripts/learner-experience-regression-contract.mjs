import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const read = (relativePath) => readFileSync(join(root, relativePath), "utf8");
const dashboard = read("src/app/dashboard/page.tsx");
const students = read("src/app/students/page.tsx");
const loader = read("src/components/SankofaLoader.tsx");
const accordion = read("src/components/ExpandableSection.tsx");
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

if (failures.length) {
  console.error("Learner experience regression contract failed:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log("Learner experience regression contract passed.");
