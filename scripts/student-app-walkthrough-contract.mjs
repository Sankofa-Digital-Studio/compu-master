import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const modelPath = path.join(root, "src/lib/studentAppWalkthrough.ts");
const guidePath = path.join(root, "src/app/guide/page.tsx");
const facilitatorPath = path.join(root, "docs/six-hour-student-app-walkthrough-facilitator-guide.md");
const packagePath = path.join(root, "package.json");

const model = fs.readFileSync(modelPath, "utf8");
const guide = fs.readFileSync(guidePath, "utf8");
const facilitator = fs.readFileSync(facilitatorPath, "utf8");
const packageJson = JSON.parse(fs.readFileSync(packagePath, "utf8"));
const failures = [];

if (!/studentAppWalkthroughTotalMinutes\s*=\s*360/.test(model)) {
  failures.push("Walkthrough must be fixed at 360 minutes / 6 hours.");
}

const hourMatches = [...model.matchAll(/hour:\s*(\d)/g)].map((match) => Number(match[1]));
const minuteMatches = [...model.matchAll(/minutes:\s*60/g)];
if (hourMatches.length !== 6 || new Set(hourMatches).size !== 6) {
  failures.push("Walkthrough model must contain six unique hourly segments.");
}
if (minuteMatches.length !== 6) {
  failures.push("Each walkthrough segment must be 60 minutes.");
}

for (const requiredRoute of ["/students", "/dashboard", "/exam", "/practice", "/practice/support", "/guide"]) {
  if (!model.includes(`route: "${requiredRoute}"`)) {
    failures.push(`Walkthrough model must include route ${requiredRoute}.`);
  }
}

for (const requiredField of [
  "studentOutcome",
  "lecturerPrompt",
  "evidence",
  "metacognitiveCheck",
  "remediationTrigger",
]) {
  const occurrences = (model.match(new RegExp(`${requiredField}\\s*:`, "g")) ?? [])
    .length;
  if (occurrences < 6) {
    failures.push(`Each of the six segments must include ${requiredField}.`);
  }
}
if (!/Learn The App In About \{totalHours\} Hours/.test(guide)) {
  failures.push("Guide page must communicate the 6-hour walkthrough purpose.");
}
if (!/studentAppWalkthroughSegments\.map/.test(guide)) {
  failures.push("Guide page must render the walkthrough model, not hard-coded disconnected copy.");
}
if (!/Lecturer prompt/.test(guide) || !/Evidence to collect/.test(guide)) {
  failures.push("Guide page must prepare lecturer facilitation and evidence collection.");
}

for (const phrase of [
  "**Duration:** 360 minutes exactly",
  "Six-Hour Run Sheet",
  "Exact Timing Pattern Per Hour",
  "Critical Facilitation Loop",
  "Definition Of Ready For Independent LMS Use",
]) {
  if (!facilitator.includes(phrase)) {
    failures.push(`Facilitator guide missing: ${phrase}.`);
  }
}

if (!packageJson.scripts?.["test:student-app-walkthrough"]) {
  failures.push("package.json must expose test:student-app-walkthrough.");
}

if (failures.length) {
  console.error("Student app walkthrough contract failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("Student app walkthrough contract passed: 6 segments, 360 minutes.");