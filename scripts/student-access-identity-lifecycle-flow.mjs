import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { assert, cookieFromResponse } from "./test-helpers.mjs";

const port = Number(process.env.IDENTITY_FLOW_PORT ?? String(4970 + Math.floor(Math.random() * 100)));
const baseUrl = `http://127.0.0.1:${port}`;
const runId = Date.now().toString(36).toUpperCase();
const nextCode = `FLOW${runId.slice(-6)}`;

function startDevServer() {
  return spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", String(port)],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NODE_ENV: "development",
        STUDENT_PILOT_ALLOW_ALL: "true",
      },
      stdio: process.env.IDENTITY_FLOW_DEBUG ? "inherit" : "ignore",
    }
  );
}

async function waitForAppReady(timeoutMs = 120_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(`${baseUrl}/api/intervention/students?subjectCode=n5`, {
        cache: "no-store",
      });
      if (response.status === 200 || response.status === 400 || response.status === 401) {
        return;
      }
    } catch {
      // waiting for dev server warmup
    }
    await sleep(1_000);
  }
  throw new Error("Timed out waiting for identity lifecycle app readiness.");
}

async function stopDevServer(child) {
  if (!child || child.killed || child.exitCode !== null) {
    return;
  }
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    sleep(7_000),
  ]);
}

async function postJson(path, body, cookie = "") {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

const child = startDevServer();
let originalStudent = null;
let teacherCookie = "";

try {
  await waitForAppReady();

  const teacherResponse = await postJson("/api/teacher-access", {
    pin: process.env.TEACHER_ACCESS_PIN ?? "SANKOFA2040",
  });
  assert(teacherResponse.ok, "Teacher login failed for identity lifecycle flow.");
  teacherCookie = `sankofa-teacher-access=${cookieFromResponse(
    teacherResponse,
    "sankofa-teacher-access"
  )}`;

  const rosterResponse = await fetch(`${baseUrl}/api/intervention/students?subjectCode=n5`, {
    headers: { Cookie: teacherCookie },
  });
  assert(rosterResponse.ok, "Could not load lecturer roster.");
  const roster = await rosterResponse.json();
  originalStudent = roster.identities?.find(
    (identity) => identity.subjectCode === "n5" && identity.allocatedNumber
  );
  assert(originalStudent, "No N5 student with a profile code was available.");

  const originalCode = originalStudent.allocatedNumber;
  const rotateResponse = await postJson(
    "/api/intervention/admin",
    {
      action: "rotate_identity_access_code",
      subjectCode: originalStudent.subjectCode,
      studentCode: originalStudent.studentCode,
      nextAllocatedNumber: nextCode,
    },
    teacherCookie
  );
  if (!rotateResponse.ok) {
    throw new Error(`Rotation failed: ${await rotateResponse.text()}`);
  }

  const oldCodeResponse = await postJson("/api/intervention/students", {
    subjectCode: originalStudent.subjectCode,
    allocatedNumber: originalCode,
    accessCode: originalCode,
    studentCode: originalStudent.studentCode,
    deviceId: `identity-flow-old-${runId}`,
  });
  const oldCodeBody = await oldCodeResponse.json().catch(() => ({}));
  assert(
    oldCodeResponse.status === 403 && oldCodeBody.error === "invalid_access_code",
    `Old code was not rejected after rotation: ${oldCodeResponse.status} ${JSON.stringify(oldCodeBody)}`
  );

  const overrideReason = `Focused lifecycle verification ${runId}`;
  const overrideResponse = await postJson(
    "/api/intervention/students",
    {
      subjectCode: originalStudent.subjectCode,
      allocatedNumber: nextCode,
      accessCode: nextCode,
      studentCode: originalStudent.studentCode,
      deviceId: `identity-flow-override-${runId}`,
      lecturerOverride: true,
      overrideReason,
    },
    teacherCookie
  );
  if (!overrideResponse.ok) {
    throw new Error(`Lecturer override failed: ${await overrideResponse.text()}`);
  }

  const auditResponse = await postJson(
    "/api/intervention/admin",
    {
      action: "export_identity_audit",
      subjectCode: originalStudent.subjectCode,
    },
    teacherCookie
  );
  if (!auditResponse.ok) {
    throw new Error(`Identity audit export failed: ${await auditResponse.text()}`);
  }
  const audit = await auditResponse.json();
  const eventNames = new Set((audit.events ?? []).map((event) => event.eventName));
  assert(eventNames.has("access_code_rotated"), "Audit export did not include rotation event.");
  assert(
    eventNames.has("lecturer_override_requested") && eventNames.has("lecturer_override_completed"),
    "Audit export did not include lecturer override events."
  );
  assert(
    (audit.events ?? []).some((event) => event.metadata?.overrideReason === overrideReason),
    "Audit export did not preserve the lecturer override reason."
  );

  console.log("Student identity lifecycle flow passed.");
} finally {
  if (originalStudent && teacherCookie) {
    await postJson(
      "/api/intervention/admin",
      {
        action: "rotate_identity_access_code",
        subjectCode: originalStudent.subjectCode,
        studentCode: originalStudent.studentCode,
        nextAllocatedNumber: originalStudent.allocatedNumber,
      },
      teacherCookie
    ).catch(() => undefined);
  }
  await stopDevServer(child);
}
