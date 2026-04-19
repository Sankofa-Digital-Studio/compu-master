import { execSync } from "node:child_process";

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

if (isProduction) {
  runStreaming("cmd /c vercel deploy --prod --yes");
} else {
  runStreaming("cmd /c vercel deploy --yes");
}
