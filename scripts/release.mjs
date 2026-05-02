import { execSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

function run(command, options = {}) {
  return execSync(command, {
    stdio: "pipe",
    encoding: "utf8",
    ...options,
  }).trim();
}

function runStreaming(command) {
  execSync(command, {
    stdio: "inherit",
    encoding: "utf8",
  });
}

function runCapture(command) {
  return execSync(command, {
    stdio: "pipe",
    encoding: "utf8",
  });
}

const branch = run("git rev-parse --abbrev-ref HEAD");
const normalizedBranch = branch.toLowerCase();
const productionBranches = new Set(["prod", "production", "main", "master"]);
const isProduction = productionBranches.has(normalizedBranch);
const teacherPinHash = (process.env.TEACHER_ACCESS_PIN_HASH_SHA256 ?? "").trim();
const teacherPin = (process.env.TEACHER_ACCESS_PIN ?? "").trim();

console.log(`Release branch: ${branch}`);
console.log(`Release mode: ${isProduction ? "production" : "preview"}`);

if (isProduction && !teacherPinHash) {
  throw new Error(
    "TEACHER_ACCESS_PIN_HASH_SHA256 is required for production release."
  );
}

if (isProduction && teacherPin && teacherPin === "SANKOFA2040") {
  throw new Error(
    "Default teacher pin value cannot be used for production release."
  );
}

runStreaming("npm run lint");
runStreaming("npm run build");

const deployOutput = isProduction
  ? runCapture("cmd /c vercel deploy --prod --yes")
  : runCapture("cmd /c vercel deploy --yes");

process.stdout.write(deployOutput);

const inspectMatch = deployOutput.match(/Inspect:\s+(https?:\/\/\S+)/i);
const productionMatch = deployOutput.match(/Production:\s+(https?:\/\/\S+)/i);
const aliasedMatch = deployOutput.match(/Aliased:\s+(https?:\/\/\S+)/i);
const releaseSha = run("git rev-parse --short HEAD");
const timestamp = new Date().toISOString();

const docsDir = path.join(process.cwd(), "docs");
if (!existsSync(docsDir)) {
  mkdirSync(docsDir, { recursive: true });
}

const auditPath = path.join(docsDir, "release_audit_log.md");
if (!existsSync(auditPath)) {
  writeFileSync(
    auditPath,
    "# Release Audit Log\n\n| Timestamp (UTC) | Branch | SHA | Inspect URL | Production URL | Alias |\n|---|---|---|---|---|---|\n",
    "utf8"
  );
}

appendFileSync(
  auditPath,
  `| ${timestamp} | ${branch} | ${releaseSha} | ${inspectMatch?.[1] ?? "-"} | ${productionMatch?.[1] ?? "-"} | ${aliasedMatch?.[1] ?? "-"} |\n`,
  "utf8"
);

console.log(`Release audit log updated: ${auditPath}`);

