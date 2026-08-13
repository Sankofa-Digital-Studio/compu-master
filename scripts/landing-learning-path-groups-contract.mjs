import { readFileSync } from "node:fs";
import { join } from "node:path";

const landingPage = readFileSync(join(process.cwd(), "src", "app", "page.tsx"), "utf8");
const expectedGroups = [
  ["NATED", "Computer Practice N5", "Computer Practice N6", "Information Processing N6"],
  ["Certifications", "Cisco", "CompTIA A+"],
  ["NSC", "CAT Grade 12"],
];
const failures = [];

for (const [group, ...paths] of expectedGroups) {
  if (!landingPage.includes(`title: "${group}"`)) failures.push(`Missing group: ${group}`);
  for (const path of paths) {
    if (!landingPage.includes(`title: "${path}"`)) failures.push(`Missing ${group} subsection: ${path}`);
  }
}
for (const token of [
  'aria-label="Learning path groups"',
  'code: "information-processing-n6"',
  'aria-current={path.code === subjectCode ? "page" : undefined}',
  'clearStoredSubjectCode();',
  'Change learning path',
]) {
  if (!landingPage.includes(token)) failures.push(`Missing grouped behavior: ${token}`);
}

if (failures.length) {
  console.error("Landing learning-path grouping contract failed:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}
console.log("Landing learning-path grouping contract passed.");