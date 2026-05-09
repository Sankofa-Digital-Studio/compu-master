const requiredCodes = [
  "topic2_s1a_guide",
  "topic2_s1a_worked",
  "topic2_s1a_challenge",
  "topic2_s1b_guide",
  "topic2_s1b_worked",
  "topic2_s1b_challenge",
  "topic2_s2a_guide",
  "topic2_s2a_worked",
  "topic2_s2a_challenge",
  "topic2_s2b_guide",
  "topic2_s2b_worked",
  "topic2_s2b_challenge",
  "topic4_s1a_guide",
  "topic4_s1a_worked",
  "topic4_s1a_challenge",
  "topic4_s1b_guide",
  "topic4_s1b_worked",
  "topic4_s1b_challenge",
  "topic4_s1c_guide",
  "topic4_s1c_worked",
  "topic4_s1c_challenge",
];

const fs = await import("node:fs/promises");
const [
  presetText,
  taskCatalogText,
  lifecycleText,
  adminPageText,
  storeText,
  studentUploadsText,
  navbarText,
  criticalPageText,
  n5InterventionText,
  contentRegistryText,
  studentCbtHtml,
  lecturerScriptText,
  studentCbt1bHtml,
  lecturerScript1bText,
] = await Promise.all([
  fs.readFile("src/lib/assessmentCodePresets.ts", "utf8"),
  fs.readFile("src/lib/topicTaskCatalog.ts", "utf8"),
  fs.readFile("src/lib/topicContentLifecycle.ts", "utf8"),
  fs.readFile("src/app/admin/page.tsx", "utf8"),
  fs.readFile("src/lib/interventionStore.ts", "utf8"),
  fs.readFile("src/app/api/intervention/student-uploads/route.ts", "utf8"),
  fs.readFile("src/components/Navbar.tsx", "utf8"),
  fs.readFile("src/app/admin/critical/page.tsx", "utf8"),
  fs.readFile("src/lib/n5Intervention.ts", "utf8"),
  fs.readFile("src/lib/contentRegistry.ts", "utf8"),
  fs.readFile("public/topic2-section1a-student-cbt.html", "utf8"),
  fs.readFile("docs/topic2-section1a-lecturer-script.md", "utf8"),
  fs.readFile("public/topic2-section1b-student-cbt.html", "utf8"),
  fs.readFile("docs/topic2-section1b-lecturer-script.md", "utf8"),
]);

const failures = [];
const missingPresets = requiredCodes.filter((code) => !presetText.includes(`value: "${code}"`));
const missingTasks = requiredCodes.filter((code) => !taskCatalogText.includes(`code: "${code}"`));

if (missingPresets.length > 0) {
  failures.push(...missingPresets.map((code) => `missing preset code: ${code}`));
}

if (missingTasks.length > 0) {
  failures.push(...missingTasks.map((code) => `missing task catalog code: ${code}`));
}

const requiredLifecycleTokens = [
  'topic2_s1b: "1B"',
  'topic2_s2a: "2A"',
  'topic2_s2b: "2B"',
  'topic2_s3: "3"',
  'topic2_mastery: "Mastery"',
  'normalized.includes("_worked")',
  'normalized.includes("_challenge")',
  'normalized.includes("_guide")',
  "inferTopicArtifactTypeFromAssessmentCode",
];

for (const token of requiredLifecycleTokens) {
  if (!lifecycleText.includes(token)) {
    failures.push(`missing lifecycle invariant: ${token}`);
  }
}

const sourceInvariants = [
  [adminPageText, "inferTopic2SectionCode(uploadAssessmentCode)", "admin upload UI must use shared Topic 2 inference"],
  [storeText, "subjectCode: SubjectCode;", "topic section state must include subject scope"],
  [studentUploadsText, "state.subjectCode", "student upload filter must use subject-scoped release state"],
  [navbarText, "getCriticalLearnerRows(payload.attempts).length", "navbar critical badge must use shared latest-learner logic"],
  [criticalPageText, "getCriticalLearnerRows(data.attempts)", "critical cockpit must use shared latest-learner logic"],
  [n5InterventionText, 'id: "gate-01b"', "Topic 2 Section 1A gate must exist"],
  [n5InterventionText, "questions: [", "Topic 2 Section 1A gate must have live questions"],
  [n5InterventionText, 'examScopeLabel: "Topic 2 Section 1A"', "Topic 2 Section 1A gate must expose exam scope metadata"],
  [n5InterventionText, '...getAssessmentResourcePlan("gate-01b")', "Topic 2 Section 1A gate must use explicit resource plan"],
  [contentRegistryText, '"gate-01b"', "Topic 2 Section 1A resource and evidence registry must be mapped"],
  [studentCbtHtml, "Network Classification CBT Guide", "Topic 2 Section 1A student CBT HTML artifact must exist"],
  [lecturerScriptText, "Automated Marking Map", "Topic 2 Section 1A lecturer marking script must exist"],
  [n5InterventionText, 'id: "gate-01b2"', "Topic 2 Section 1B gate must exist"],
  [n5InterventionText, 'examScopeLabel: "Topic 2 Section 1B"', "Topic 2 Section 1B gate must expose exam scope metadata"],
  [n5InterventionText, '...getAssessmentResourcePlan("gate-01b2")', "Topic 2 Section 1B gate must use explicit resource plan"],
  [n5InterventionText, 'requiresCompletionOf: ["gate-01b2"]', "Topic 2 Section 2A must wait for Section 1B"],
  [contentRegistryText, '"gate-01b2"', "Topic 2 Section 1B resource and evidence registry must be mapped"],
  [studentCbt1bHtml, "Network Components CBT Guide", "Topic 2 Section 1B student CBT HTML artifact must exist"],
  [lecturerScript1bText, "Automated Marking Map", "Topic 2 Section 1B lecturer marking script must exist"],
];

for (const [text, token, label] of sourceInvariants) {
  if (!text.includes(token)) {
    failures.push(label);
  }
}

if (failures.length > 0) {
  console.error("Topic lifecycle contract failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("Topic lifecycle contract passed.");

