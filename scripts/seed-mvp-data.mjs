import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const HOST = "127.0.0.1";
const PORT = Number(process.env.SEED_PORT ?? "4320");
const BASE_URL = `http://${HOST}:${PORT}`;

function startDevServer() {
  return spawn(process.execPath, ["scripts/dev.mjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      HOST,
      PORT: String(PORT),
    },
    stdio: "ignore",
  });
}

async function waitForReady(url, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (response.ok) {
        return;
      }
    } catch {
      // warmup
    }
    await sleep(1_000);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function shutdown(child) {
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    sleep(7_000),
  ]);
}

const child = startDevServer();

try {
  await waitForReady(`${BASE_URL}/api/health`);
  const response = await fetch(`${BASE_URL}/api/intervention/students?subjectCode=n5`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Could not fetch seeded students.");
  }
  const payload = await response.json();
  const identities = Array.isArray(payload.identities) ? payload.identities : [];
  if (identities.length < 1) {
    throw new Error("Seeding did not produce any learner identities.");
  }
  console.log(`Seed verification passed with ${identities.length} learner identities.`);
} finally {
  await shutdown(child);
}
