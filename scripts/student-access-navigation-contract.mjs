import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const routeFiles = [
  "src/app/dashboard/page.tsx",
  "src/app/exam/page.tsx",
  "src/app/practice/page.tsx",
  "src/app/practice/support/page.tsx",
];

const failures = [];

for (const relativePath of routeFiles) {
  const absolutePath = path.join(root, relativePath);
  const source = fs.readFileSync(absolutePath, "utf8");
  const targets = [...source.matchAll(/scrollToId\("([^"]+)"\)/g)].map(
    (match) => match[1]
  );

  for (const target of targets) {
    const idPattern = new RegExp(`id=["']${target}["']`);
    if (!idPattern.test(source)) {
      failures.push(`${relativePath}: scrollToId("${target}") has no matching id.`);
    }
  }

  if (/window\.location\.href\s*=\s*`\/students\?subject=/.test(source)) {
    failures.push(
      `${relativePath}: direct Student Access redirect loses the current next path.`
    );
  }
}

const middleware = fs.readFileSync(path.join(root, "middleware.ts"), "utf8");
if (/STUDENT_PROTECTED_PATHS|sankofa-student-access/.test(middleware)) {
  failures.push(
    "middleware.ts: student route shells must not be blocked before client repair can run."
  );
}

if (failures.length) {
  console.error("Student access/navigation contract failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `Student access/navigation contract passed: ${routeFiles.length} route files checked.`
);
