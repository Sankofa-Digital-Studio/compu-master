import {
  assert,
  cookieFromResponse,
  startDevServer,
  stopDevServer,
  waitForReady,
} from "./test-helpers.mjs";

const port = Number(
  process.env.E2E_PORT ?? String(4732 + Math.floor(Math.random() * 200))
);
const baseUrl = `http://127.0.0.1:${port}`;
const child = startDevServer({ port });
const runId = `e2e-${Date.now()}`;

try {
  await waitForReady(baseUrl);

  const teacherResponse = await fetch(`${baseUrl}/api/teacher-access`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: process.env.TEACHER_ACCESS_PIN ?? "SANKOFA2040" }),
  });
  assert(teacherResponse.ok, "Teacher login failed for lecturer flow.");
  const teacherCookie = cookieFromResponse(teacherResponse, "sankofa-teacher-access");
  assert(Boolean(teacherCookie), "Teacher cookie missing.");

  const rosterResponse = await fetch(`${baseUrl}/api/intervention/students?subjectCode=n5`, {
    headers: { Cookie: `sankofa-teacher-access=${teacherCookie}` },
  });
  assert(rosterResponse.ok, "Could not load student roster.");
  const roster = await rosterResponse.json();
  const firstStudent = roster.identities?.[0];
  assert(firstStudent, "No student identity found for E2E flow.");
  assert(firstStudent.allocatedNumber, "Teacher roster did not include a profile code.");

  const claimResponse = await fetch(`${baseUrl}/api/intervention/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subjectCode: firstStudent.subjectCode,
      allocatedNumber: firstStudent.allocatedNumber,
      accessCode: firstStudent.allocatedNumber,
      deviceId: "e2e-device",
      verificationLastName: firstStudent.lastName,
      verificationAllocatedNumber: firstStudent.allocatedNumber,
    }),
  });
  if (!claimResponse.ok) {
    const detail = await claimResponse.text();
    throw new Error(`Student claim failed (${claimResponse.status}): ${detail}`);
  }
  const studentCookie = cookieFromResponse(claimResponse, "sankofa-student-access");
  assert(Boolean(studentCookie), "Student session cookie was not issued.");

  const catalogResponse = await fetch(
    `${baseUrl}/api/intervention/catalog?subjectCode=${firstStudent.subjectCode}`
  );
  assert(catalogResponse.ok, "Could not load subject catalog.");
  const catalog = await catalogResponse.json();
  const assessmentId = catalog.subject?.assessments?.[0]?.id;
  assert(assessmentId, "No assessment available for student flow.");

  const startedAt = Date.now() - 60_000;
  const startAttempt = await fetch(`${baseUrl}/api/intervention/attempt`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `sankofa-student-access=${studentCookie}`,
      "Idempotency-Key": `${runId}-attempt-start`,
    },
    body: JSON.stringify({
      subjectCode: firstStudent.subjectCode,
      assessmentId,
      studentCode: firstStudent.studentCode,
      startedAt,
      endTime: startedAt + 45 * 60_000,
      answers: {},
      updatedAt: Date.now(),
    }),
  });
  if (!startAttempt.ok) {
    const detail = await startAttempt.text();
    throw new Error(`Attempt start failed (${startAttempt.status}): ${detail}`);
  }

  const submitAttempt = await fetch(`${baseUrl}/api/intervention/attempt`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `sankofa-student-access=${studentCookie}`,
      "Idempotency-Key": `${runId}-attempt-submit`,
    },
    body: JSON.stringify({
      subjectCode: firstStudent.subjectCode,
      assessmentId,
      studentCode: firstStudent.studentCode,
      startedAt,
      endTime: startedAt + 45 * 60_000,
      answers: { q1: 1 },
      submittedAt: Date.now(),
      score: 1,
      total: 1,
      result: {
        percent: 100,
        rawScore: 1,
        deductionTotal: 0,
        readinessBand: "exam_ready",
        rubricScores: [],
        deductions: [],
        recommendedFocus: [],
      },
      updatedAt: Date.now(),
    }),
  });
  if (!submitAttempt.ok) {
    const detail = await submitAttempt.text();
    throw new Error(`Attempt submit failed (${submitAttempt.status}): ${detail}`);
  }

  const adminResponse = await fetch(`${baseUrl}/api/intervention/admin`, {
    headers: { Cookie: `sankofa-teacher-access=${teacherCookie}` },
  });
  assert(adminResponse.ok, "Lecturer admin flow failed.");

  console.log("E2E learner + lecturer flows passed.");
} finally {
  await stopDevServer(child);
}
