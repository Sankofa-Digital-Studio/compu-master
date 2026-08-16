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

const studentsPage = fs.readFileSync(path.join(root, "src/app/students/page.tsx"), "utf8");
if (!/const profileClusterRanges = \[[\s\S]*A-D[\s\S]*E-H[\s\S]*I-L[\s\S]*M-P[\s\S]*Q-T[\s\S]*U-Z/.test(studentsPage)) {
  failures.push("src/app/students/page.tsx: learner profiles must be grouped by surname range accordions.");
}
if (!/type ProfileSortField = "lastName" \| "firstName";/.test(studentsPage) || !/getProfileCluster\(identity, profileSortField\)/.test(studentsPage)) {
  failures.push("src/app/students/page.tsx: profile accordion grouping must support explicit first-name or last-name sorting.");
}
if (/href=\{requestedNextPath\}/.test(studentsPage)) {
  failures.push("src/app/students/page.tsx: continue actions must restore or create a learner session before navigation.");
}
if (!/onClick=\{\(\) => void handleContinueCurrentLock\(\)\}/.test(studentsPage)) {
  failures.push("src/app/students/page.tsx: requested-page continue must use the session-restore handler.");
}

const studentsRoute = fs.readFileSync(
  path.join(root, "src/app/api/intervention/students/route.ts"),
  "utf8"
);
if (!/teacherAccess\s*\?\s*identities\s*:\s*identities\.map\(redactStudentAccessCode\)/.test(studentsRoute)) {
  failures.push("src/app/api/intervention/students/route.ts: profile access codes must only be visible with lecturer access.");
}
if (!/payload\.lecturerOverride && !teacherAccess[\s\S]*teacher_access_required/.test(studentsRoute)) {
  failures.push("src/app/api/intervention/students/route.ts: lecturer override must require active lecturer access.");
}
if (!/allowDeviceOverride:\s*Boolean\(payload\.lecturerOverride && teacherAccess\)/.test(studentsRoute)) {
  failures.push("src/app/api/intervention/students/route.ts: device override must only activate when lecturer access is active.");
}

const adminPage = fs.readFileSync(path.join(root, "src/app/admin/page.tsx"), "utf8");
if (!/function buildRosterProfileCode/.test(adminPage) || !/Generate Profile Code/.test(adminPage)) {
  failures.push("src/app/admin/page.tsx: lecturer roster must include a profile-code generator.");
}
if (!/Generated Mr Otto profile code first/.test(adminPage) || !/sortProfileCodesWithMrOttoFirst/.test(adminPage)) {
  failures.push("src/app/admin/page.tsx: Mr Otto profile code must be generated and listed first.");
}
if (!/function buildRosterProfileCodeHandoutHtml/.test(adminPage) || !/Print Handout/.test(adminPage)) {
  failures.push("src/app/admin/page.tsx: lecturer roster must include a printable profile-code handout.");
}
if (!/function buildRosterProfileCodeCsv/.test(adminPage) || !/Download CSV/.test(adminPage)) {
  failures.push("src/app/admin/page.tsx: lecturer roster must include a downloadable profile-code export.");
}
if (!/Lecturer-only\. Give each learner only their own profile code\./.test(adminPage)) {
  failures.push("src/app/admin/page.tsx: profile-code handout must stay lecturer-only and per-learner scoped.");
}
if (!/consolePanelHashes/.test(adminPage) || !/openConsolePanel/.test(adminPage)) {
  failures.push("src/app/admin/page.tsx: lecturer console panel pills must update the active panel from hash and click.");
}
if (!/id="console-panel-stage"/.test(adminPage) || !/min-h-\[52rem\]/.test(adminPage)) {
  failures.push("src/app/admin/page.tsx: lecturer console panels need a stable stage to reduce click-induced layout movement.");
}
if (!/id="lecturer-console-top"/.test(adminPage) || !/Back to Top/.test(adminPage)) {
  failures.push("src/app/admin/page.tsx: lecturer console must include a back-to-top control.");
}

const navbar = fs.readFileSync(path.join(root, "src/components/Navbar.tsx"), "utf8");
if (!/examUxBundle && !isLecturerArea/.test(navbar)) {
  failures.push("src/components/Navbar.tsx: lecturer navigation should be consolidated into the menu instead of the crowded top row.");
}
if (!/lecturerSessionActive \?/.test(navbar) || !/Log Out Lecturer/.test(navbar)) {
  failures.push("src/components/Navbar.tsx: lecturer logout must only appear when a lecturer session is active.");
}
if (!/clearingLecturer \?/.test(navbar) || !/fixed inset-0[\s\S]*Logging out lecturer/.test(navbar)) {
  failures.push("src/components/Navbar.tsx: lecturer logout must show a blocking full-screen loader.");
}
if (/isLecturerArea \?[\s\S]{0,120}Student Profile/.test(navbar)) {
  failures.push("src/components/Navbar.tsx: lecturer menu must not repeat student-profile content.");
}

const teacherAccessPage = fs.readFileSync(path.join(root, "src/app/teacher-access/page.tsx"), "utf8");
if (!/1\. Home/.test(teacherAccessPage) || !/2\. Student Access/.test(teacherAccessPage)) {
  failures.push("src/app/teacher-access/page.tsx: lecturer login must include Home and Student Access secondary buttons.");
}

const homePage = fs.readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
if (/Open Online Register/.test(homePage)) {
  failures.push("src/app/page.tsx: landing readiness route must not show the online register button.");
}
if (!/id="readiness-map"/.test(homePage) || !/Complete Readiness Map/.test(homePage)) {
  failures.push("src/app/page.tsx: student access warning must anchor learners back to the readiness map.");
}
if (!/readinessMapComplete/.test(homePage) || !/writeReadinessAccessRoute/.test(homePage)) {
  failures.push("src/app/page.tsx: student access must require a completed readiness map and store the selected route.");
}
if (!/45-55%/.test(homePage) || !/60-65%/.test(homePage) || !/70-85%/.test(homePage) || !/85-90%/.test(homePage)) {
  failures.push("src/app/page.tsx: readiness map must show the required pass-mark threshold bands.");
}
if (!/Elite 90%\+ is lecturer released only/.test(homePage)) {
  failures.push("src/app/page.tsx: elite readiness must remain hidden behind lecturer release.");
}
if (/workload|Task Load/.test(homePage)) {
  failures.push("src/app/page.tsx: readiness copy must avoid harsh workload framing.");
}

const dashboardPage = fs.readFileSync(path.join(root, "src/app/dashboard/page.tsx"), "utf8");
if (!/readReadinessAccessRoute/.test(dashboardPage) || !/Readiness Route Selected/.test(dashboardPage)) {
  failures.push("src/app/dashboard/page.tsx: dashboard must surface the selected readiness route after student access opens.");
}
if (!/mastery assessment designed to move current 70-85% performance toward the 85% target/.test(dashboardPage)) {
  failures.push("src/app/dashboard/page.tsx: working route must communicate the mastery assessment bridge.");
}
if (!/three topic-linked exam papers from the question bank/.test(dashboardPage)) {
  failures.push("src/app/dashboard/page.tsx: strong route must communicate the exam-paper proof path.");
}

const n5GatesPage = fs.readFileSync(path.join(root, "src/app/n5-gates/page.tsx"), "utf8");
if (!/const topicOrder = \["Topic 1", "Topic 2", "Topic 3", "Topic 4", "Topic 5"\] as const/.test(n5GatesPage)) {
  failures.push("src/app/n5-gates/page.tsx: gate navigation must be grouped by Topic 1-5.");
}
if (!/Topic Navigator/.test(n5GatesPage) || /Jump To Gate/.test(n5GatesPage)) {
  failures.push("src/app/n5-gates/page.tsx: gate navigation must use grouped topic navigation, not a flat jump wall.");
}
if (!/Prev Topic/.test(n5GatesPage) || !/Next Topic/.test(n5GatesPage)) {
  failures.push("src/app/n5-gates/page.tsx: topic navigation must provide backwards and next-topic controls.");
}
if (!/Prev Section/.test(n5GatesPage) || !/Next Section/.test(n5GatesPage)) {
  failures.push("src/app/n5-gates/page.tsx: in-topic navigation must provide backwards and next-section controls.");
}
if (/className="mt-3 flex flex-wrap gap-2"[\s\S]{0,600}href=\{`#\$\{gate\.id\}`\}/.test(n5GatesPage)) {
  failures.push("src/app/n5-gates/page.tsx: gate navigation must not render every subsection as one flat chip list.");
}
for (const lecturerOnlyTerm of ["Lecturer Guide", "Memo / Rubric", "Question Bank"]) {
  if (n5GatesPage.includes(lecturerOnlyTerm)) {
    failures.push(`src/app/n5-gates/page.tsx: student-facing N5 route exposes lecturer-only artifact label "${lecturerOnlyTerm}".`);
  }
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
