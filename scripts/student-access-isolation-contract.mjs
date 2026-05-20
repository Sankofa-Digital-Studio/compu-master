import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const failures = [];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function assertSource(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

const studentsRoute = read("src/app/api/intervention/students/route.ts");
const store = read("src/lib/interventionStore.ts");
const studentsPage = read("src/app/students/page.tsx");
const studentSession = read("src/lib/studentSession.ts");
const profileRoute = read("src/app/api/intervention/profile/route.ts");
const adminRoute = read("src/app/api/intervention/admin/route.ts");

assertSource(
  /function redactStudentAccessCode[\s\S]*allocatedNumber:\s*""[\s\S]*activeDeviceId:\s*undefined[\s\S]*lastVerifiedAt:\s*undefined/.test(
    studentsRoute
  ),
  "Public student roster must redact access code and device recovery metadata."
);
assertSource(
  /teacherAccess\s*\?\s*identities\s*:\s*identities\.map\(redactStudentAccessCode\)/.test(
    studentsRoute
  ),
  "Only teacher-authenticated roster reads may include access codes."
);
assertSource(
  /if \(!accessCode\)[\s\S]*throw new Error\("access_code_required"\)/.test(store),
  "Existing student claims must reject missing access codes."
);
assertSource(
  /if \(accessCode !== existing\.allocatedNumber\)[\s\S]*throw new Error\("invalid_access_code"\)/.test(
    store
  ),
  "Existing student claims must reject another learner's access code."
);
assertSource(
  /code === "access_code_required" \|\| code === "invalid_access_code"[\s\S]*\?\s*403/.test(
    studentsRoute
  ),
  "Access-code failures must be forbidden responses, not session-issuing fallthroughs."
);
assertSource(
  /accessCode,\s*studentCode: selectedIdentity\.studentCode/.test(studentsPage),
  "Student access UI must submit the selected learner and entered access code together."
);
assertSource(
  /disabled=\{claiming \|\| !accessCode\.trim\(\)\}/.test(studentsPage),
  "Student access UI must not submit an empty access code."
);
assertSource(
  /accessCode:\s*allocatedNumber/.test(studentSession),
  "Session recovery must replay the locally stored code when rebuilding the server cookie."
);
assertSource(
  /requestedStudentCode\s*&&[\s\S]*requestedStudentCode !== studentSession!\.studentCode[\s\S]*forbidden_student_scope/.test(
    profileRoute
  ),
  "Student profile reads must reject another learner's studentCode under a student session."
);
assertSource(
  /const scopedStudentCode = teacherAccess[\s\S]*:\s*studentSession!\.studentCode/.test(
    profileRoute
  ),
  "Student profile writes must be scoped to the session learner, not the request payload."
);
assertSource(
  /rotateStudentIdentityAccessCode/.test(store) &&
    /access_code_rotated/.test(store) &&
    /getIdentityRowByAllocatedNumber/.test(store),
  "Identity lifecycle must support lecturer-only access-code rotation without changing the stable student code."
);
assertSource(
  /rotate_identity_access_code/.test(adminRoute) &&
    /export_identity_audit/.test(adminRoute) &&
    /identity_audit_exported/.test(adminRoute),
  "Admin route must expose lecturer-only rotation and identity audit export actions."
);
assertSource(
  /lecturer_override_requested/.test(studentsRoute) &&
    /lecturer_override_completed/.test(studentsRoute) &&
    /overrideReason/.test(studentsRoute),
  "Lecturer override must capture a reason and write requested/completed audit events."
);

if (failures.length) {
  console.error("Student access isolation contract failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("Student access isolation contract passed.");
