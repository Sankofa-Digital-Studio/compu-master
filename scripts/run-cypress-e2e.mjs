import cypress from "cypress";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startDevServer, stopDevServer, waitForReady } from "./test-helpers.mjs";

const port = Number(process.env.CYPRESS_E2E_PORT ?? 4789);
const baseUrl = process.env.CYPRESS_BASE_URL ?? `http://127.0.0.1:${port}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "cmc-cypress-e2e-"));

if (process.env.CYPRESS_SKIP_BUILD !== "1") {
  const build = spawnSync(
    process.execPath,
    ["node_modules/next/dist/bin/next", "build", "--webpack"],
    {
      cwd: process.cwd(),
      env: process.env,
      stdio: "inherit",
    }
  );

  if (build.status !== 0) {
    fs.rmSync(dataDir, { recursive: true, force: true });
    process.exit(build.status ?? 1);
  }
}

if (!fs.existsSync(path.join(process.cwd(), ".next", "BUILD_ID"))) {
  throw new Error("Production build is missing. Run `npm run build` before `npm run test:e2e:cypress`.");
}

const child = startDevServer({
  port,
  env: {
    INTERVENTION_DATA_DIR: dataDir,
    TEACHER_ACCESS_PIN: process.env.TEACHER_ACCESS_PIN ?? "SANKOFA2040",
  },
});

let exitCode = 0;

try {
  await waitForReady(baseUrl, 120_000);
  const results = await cypress.run({
    config: {
      baseUrl,
    },
  });

  if (results.status === "failed" || results.totalFailed > 0) {
    exitCode = 1;
  }
} finally {
  await stopDevServer(child);
  fs.rmSync(dataDir, { recursive: true, force: true });
}

process.exit(exitCode);
