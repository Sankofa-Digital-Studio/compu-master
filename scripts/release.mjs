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

console.log(`Release branch: ${branch}`);
console.log(`Release mode: ${isProduction ? "production" : "preview"}`);

runStreaming("npm run build");

if (isProduction) {
  runStreaming("cmd /c vercel deploy --prod --yes");
} else {
  runStreaming("cmd /c vercel deploy --yes");
}
