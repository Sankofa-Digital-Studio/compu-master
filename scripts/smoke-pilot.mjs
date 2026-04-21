import {
  assert,
  cookieFromResponse,
  startDevServer,
  stopDevServer,
  waitForReady,
} from "./test-helpers.mjs";

const port = Number(
  process.env.SMOKE_PORT ?? String(4330 + Math.floor(Math.random() * 200))
);
const baseUrl = `http://127.0.0.1:${port}`;
const child = startDevServer({ port });

try {
  await waitForReady(baseUrl);

  const health = await fetch(`${baseUrl}/api/health`, { cache: "no-store" });
  assert(health.ok, "Health endpoint is unavailable.");

  const teacherAccess = await fetch(`${baseUrl}/api/teacher-access`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: process.env.TEACHER_ACCESS_PIN ?? "SANKOFA2040" }),
  });
  assert(teacherAccess.ok, "Teacher access could not be established.");

  const teacherCookie = cookieFromResponse(teacherAccess, "sankofa-teacher-access");
  assert(Boolean(teacherCookie), "Teacher session cookie was not issued.");

  const admin = await fetch(`${baseUrl}/api/intervention/admin`, {
    headers: { Cookie: `sankofa-teacher-access=${teacherCookie}` },
  });
  assert(admin.ok, "Admin endpoint rejected authenticated teacher session.");

  const students = await fetch(`${baseUrl}/api/intervention/students?subjectCode=n5`);
  assert(students.ok, "Student roster fetch failed.");
  const studentPayload = await students.json();
  assert(Array.isArray(studentPayload.identities), "Student roster payload is invalid.");
  assert(studentPayload.identities.length > 0, "No seeded students available for smoke run.");

  console.log("Smoke checks passed.");
} finally {
  await stopDevServer(child);
}
