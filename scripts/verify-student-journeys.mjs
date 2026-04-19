import { argv, env, exit } from "node:process";

const DEFAULT_REQUIRED_EVENTS = [
  "student_profile_locked",
  "dashboard_opened",
  "gate_started",
  "gate_submitted",
  "recovery_opened",
  "support_pack_opened",
  "recovery_completed",
];

function parseArgs() {
  const params = new Map();

  for (const arg of argv.slice(2)) {
    if (!arg.startsWith("--")) {
      continue;
    }

    const [key, value = ""] = arg.slice(2).split("=");
    params.set(key, value);
  }

  return {
    baseUrl: (params.get("baseUrl") || env.VERIFY_BASE_URL || "").replace(/\/+$/, ""),
    teacherPin: params.get("teacherPin") || env.TEACHER_ACCESS_PIN || "",
    studentCode: params.get("studentCode") || "",
    subjectCode: params.get("subjectCode") || "",
    assessmentId: params.get("assessmentId") || "",
    windowMinutes: Number(params.get("windowMinutes") || "120"),
  };
}

async function loginTeacher(baseUrl, teacherPin) {
  const response = await fetch(`${baseUrl}/api/teacher-access`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ pin: teacherPin }),
  });

  if (!response.ok) {
    throw new Error(`Teacher login failed with status ${response.status}`);
  }

  const setCookie = response.headers.get("set-cookie") ?? "";
  if (!setCookie) {
    throw new Error("Teacher session cookie missing from login response");
  }

  return setCookie.split(";")[0];
}

function getEventCreatedAt(event) {
  return typeof event.createdAt === "number" ? event.createdAt : 0;
}

function printUsage() {
  console.log(
    [
      "Usage:",
      "npm run verify:journey -- --baseUrl=https://your-app --teacherPin=PIN --studentCode=n5-001 --subjectCode=n5 [--assessmentId=n5-paper-1] [--windowMinutes=120]",
      "Alternative: set VERIFY_BASE_URL and TEACHER_ACCESS_PIN env vars.",
    ].join("\n")
  );
}

async function main() {
  const options = parseArgs();
  const missingRequired = [];

  if (!options.baseUrl) {
    missingRequired.push("baseUrl");
  }
  if (!options.teacherPin) {
    missingRequired.push("teacherPin");
  }
  if (!options.studentCode) {
    missingRequired.push("studentCode");
  }
  if (!options.subjectCode) {
    missingRequired.push("subjectCode");
  }

  if (missingRequired.length > 0) {
    printUsage();
    throw new Error(`Missing required arguments: ${missingRequired.join(", ")}`);
  }

  const cookie = await loginTeacher(options.baseUrl, options.teacherPin);
  const eventsUrl = new URL(`${options.baseUrl}/api/intervention/events`);
  eventsUrl.searchParams.set("studentCode", options.studentCode);
  eventsUrl.searchParams.set("subjectCode", options.subjectCode);
  eventsUrl.searchParams.set("limit", "300");
  if (options.assessmentId) {
    eventsUrl.searchParams.set("assessmentId", options.assessmentId);
  }

  const response = await fetch(eventsUrl.toString(), {
    headers: {
      Cookie: cookie,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch events (${response.status})`);
  }

  const payload = await response.json();
  const events = Array.isArray(payload.events) ? payload.events : [];
  const lowerBound = Date.now() - options.windowMinutes * 60 * 1000;
  const recentEvents = events.filter((event) => getEventCreatedAt(event) >= lowerBound);
  const eventNames = new Set(recentEvents.map((event) => String(event.eventName)));
  const missingEvents = DEFAULT_REQUIRED_EVENTS.filter((name) => !eventNames.has(name));

  console.log(`Verification target: ${options.studentCode} (${options.subjectCode.toUpperCase()})`);
  console.log(`Event window: last ${options.windowMinutes} minutes`);
  console.log(`Events found: ${recentEvents.length}`);
  console.log(`Required events: ${DEFAULT_REQUIRED_EVENTS.join(", ")}`);

  if (missingEvents.length > 0) {
    console.error(`FAIL: Missing required events -> ${missingEvents.join(", ")}`);
    exit(1);
  }

  console.log("PASS: Required student journey events are present.");
}

main().catch((error) => {
  console.error(`Journey verification failed: ${error instanceof Error ? error.message : "unknown error"}`);
  exit(1);
});

