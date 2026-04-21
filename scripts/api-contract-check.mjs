import {
  assert,
  startDevServer,
  stopDevServer,
  waitForReady,
} from "./test-helpers.mjs";

const port = Number(
  process.env.CONTRACT_PORT ?? String(4531 + Math.floor(Math.random() * 200))
);
const baseUrl = `http://127.0.0.1:${port}`;
const child = startDevServer({ port });

try {
  await waitForReady(baseUrl);

  const missingAssessment = await fetch(`${baseUrl}/api/intervention/attempt`);
  assert(missingAssessment.status === 400, "Attempt GET should require assessmentId.");

  const teacherUnauthorized = await fetch(`${baseUrl}/api/intervention/admin`);
  assert(teacherUnauthorized.status === 401, "Admin endpoint must require teacher session.");

  const studentsMissingSubject = await fetch(`${baseUrl}/api/intervention/students`);
  assert(
    studentsMissingSubject.status === 400,
    "Students endpoint must require subject scope without teacher session."
  );

  const badPin = await fetch(`${baseUrl}/api/teacher-access`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: "WRONG" }),
  });
  assert(badPin.status === 401, "Teacher access should reject invalid pin.");

  console.log("API contract checks passed.");
} finally {
  await stopDevServer(child);
}
