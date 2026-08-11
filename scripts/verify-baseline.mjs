import { spawn } from "node:child_process";

const checks = [
  ["test:nated5-content", 60_000],
  ["test:nated6-content", 60_000],
  ["test:source-led-readiness", 60_000],
  ["test:nated5-marking", 60_000],
  ["test:nated6-marking", 60_000],
  ["test:source-led-docx", 240_000],
  ["test:student-access-navigation", 60_000],
  ["test:student-access-isolation", 60_000],
  ["lint", 120_000],
  ["build", 360_000],
];

function runCheck(script, timeoutMs) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const npmCli = process.env.npm_execpath;
    const executable = npmCli ? process.execPath : process.platform === "win32" ? "npm.cmd" : "npm";
    const args = npmCli ? [npmCli, "run", script] : ["run", script];
    const child = spawn(executable, args, { stdio: "inherit", windowsHide: true, shell: !npmCli && process.platform === "win32" });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);
    child.on("error", (error) => {
      clearTimeout(timer);
      resolve({ script, ok: false, durationMs: Date.now() - startedAt, detail: error.message });
    });
    child.on("exit", (code, signal) => {
      clearTimeout(timer);
      resolve({
        script,
        ok: !timedOut && code === 0,
        durationMs: Date.now() - startedAt,
        detail: timedOut ? `timeout after ${timeoutMs}ms` : signal ? `signal ${signal}` : `exit ${code}`,
      });
    });
  });
}

const results = [];
for (const [script, timeoutMs] of checks) {
  console.log(`\n=== Baseline check: ${script} (timeout ${timeoutMs}ms) ===`);
  const result = await runCheck(script, timeoutMs);
  results.push(result);
  if (!result.ok) break;
}

console.log("\n=== Baseline verification summary ===");
for (const result of results) {
  console.log(`${result.ok ? "PASS" : "FAIL"} ${result.script} ${(result.durationMs / 1000).toFixed(1)}s (${result.detail})`);
}
if (results.length !== checks.length || results.some((result) => !result.ok)) process.exit(1);

