import { spawn } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile, copyFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const HOST = "127.0.0.1";
const PORT = Number(process.env.VALIDATE_PORT ?? "4310");
const START_TIMEOUT_MS = 90_000;
const POLL_INTERVAL_MS = 1_200;
const ROOT = process.cwd();
const SOURCE_DB_PATH = path.join(ROOT, "data", "intervention.db");
const SOURCE_LEGACY_PATH = path.join(ROOT, "data", "intervention-attempts.json");

function startDevServer(dataDir) {
  const child = spawn(
    process.execPath,
    ["scripts/dev.mjs"],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        HOST,
        PORT: String(PORT),
        INTERVENTION_DATA_DIR: dataDir,
      },
      stdio: "ignore",
    }
  );
  return child;
}

async function stopDevServer(child) {
  if (child.killed || child.exitCode !== null) {
    return;
  }

  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    sleep(7_000),
  ]);
}

async function waitForHealth() {
  const startedAt = Date.now();
  const url = `http://${HOST}:${PORT}/api/health`;

  while (Date.now() - startedAt < START_TIMEOUT_MS) {
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (response.ok) {
        const payload = await response.json();
        if (payload?.ok && payload?.storageMode === "file") {
          return;
        }
      }
    } catch {
      // Server still warming up.
    }
    await sleep(POLL_INTERVAL_MS);
  }

  throw new Error("Timed out waiting for /api/health migration readiness.");
}

async function runScenario(name, setup) {
  const tmpRoot = await mkdtemp(path.join(os.tmpdir(), "cmc-migration-"));
  await mkdir(tmpRoot, { recursive: true });
  await setup(tmpRoot);

  const child = startDevServer(tmpRoot);

  try {
    await waitForHealth();
    console.log(`PASS: ${name}`);
  } finally {
    await stopDevServer(child);
    await rm(tmpRoot, { recursive: true, force: true });
  }
}

await runScenario("empty_data_dir_bootstrap", async () => {});

await runScenario("current_data_dir_bootstrap", async (tmpRoot) => {
  try {
    await copyFile(SOURCE_DB_PATH, path.join(tmpRoot, "intervention.db"));
  } catch {
    // Current DB may not exist yet in all environments.
  }

  try {
    const legacy = await readFile(SOURCE_LEGACY_PATH, "utf8");
    await writeFile(path.join(tmpRoot, "intervention-attempts.json"), legacy, "utf8");
  } catch {
    // Legacy file is optional.
  }
});

console.log("Migration validation completed.");
