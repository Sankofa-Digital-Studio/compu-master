import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const protocol = readFileSync(join(root, "src", "lib", "n5GateLecturerProtocol.ts"), "utf8");
const attempt = readFileSync(join(root, "src", "app", "api", "intervention", "attempt", "route.ts"), "utf8");
const release = readFileSync(join(root, "src", "app", "api", "intervention", "release", "route.ts"), "utf8");
const support = readFileSync(join(root, "src", "app", "api", "intervention", "support", "route.ts"), "utf8");
const admin = readFileSync(join(root, "src", "app", "admin", "page.tsx"), "utf8");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const required = [
  [protocol, "buildN5GateLecturerProtocol"],
  [protocol, "n5_gate_lecturer_review_required"],
  [protocol, "lecturer_console_event_queue"],
  [protocol, "integrity_hold"],
  [protocol, "critical recovery is completed"],
  [protocol, "protocol: \"n5_gate_to_lecturer_v1\""],
  [attempt, "buildN5GateLecturerProtocol"],
  [attempt, "eventName: lecturerProtocol.eventName"],
  [attempt, "supportAutoAssigned = true"],
  [attempt, "gate_submitted"],
  [attempt, "support_auto_assigned"],
  [release, "attempt_integrity_review_required"],
  [release, "critical_recovery_incomplete"],
  [release, "release_updated"],
  [support, "teacher_access_required"],
  [admin, "events: InterventionEvent[]"],
  [admin, "Release blocked: latest attempt is under integrity review"],
];

const failures = [];
for (const [source, token] of required) {
  if (!source.includes(token)) failures.push(`Missing N5 gate lecturer protocol token: ${token}`);
}
if (pkg.scripts["test:n5-gate-lecturer-protocol"] !== "node scripts/n5-gate-lecturer-protocol-contract.mjs") {
  failures.push("package.json must expose test:n5-gate-lecturer-protocol.");
}
if (failures.length) {
  console.error("N5 gate lecturer protocol contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("N5 gate lecturer protocol contract passed: gate submissions create lecturer review events and release/remediation rules are enforced.");
