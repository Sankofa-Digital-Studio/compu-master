import { execSync } from "node:child_process";

const checks = [
  { id: "build", weight: 20, command: "cmd /c npm run build" },
  { id: "contract", weight: 15, command: "cmd /c npm run test:contract" },
  { id: "smoke", weight: 20, command: "cmd /c npm run test:smoke" },
  { id: "e2e", weight: 20, command: "cmd /c npm run test:e2e" },
  { id: "load", weight: 15, command: "cmd /c npm run test:load-sanity" },
  { id: "rollback", weight: 10, command: "cmd /c npm run verify:rollback" },
];

const results = [];
let score = 0;

for (const check of checks) {
  try {
    execSync(check.command, { stdio: "pipe", encoding: "utf8" });
    results.push({ id: check.id, passed: true, weight: check.weight });
    score += check.weight;
  } catch (error) {
    results.push({
      id: check.id,
      passed: false,
      weight: check.weight,
      error: error instanceof Error ? error.message : "unknown_error",
    });
  }
}

const decision = score >= 85 ? "GO" : "NO_GO";
console.log(JSON.stringify({ score, decision, results }, null, 2));

if (decision !== "GO") {
  process.exit(1);
}

