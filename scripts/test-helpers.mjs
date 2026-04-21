import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

export function startDevServer({ port, host = "127.0.0.1", env = {} }) {
  const child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      host,
      "--port",
      String(port),
    ],
    {
    cwd: process.cwd(),
    env: {
      ...process.env,
      HOST: host,
      PORT: String(port),
      NODE_ENV: "production",
      ...env,
    },
    stdio: "ignore",
    }
  );
  return child;
}

export async function stopDevServer(child) {
  if (!child || child.killed || child.exitCode !== null) {
    return;
  }
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    sleep(7_000),
  ]);
}

export async function waitForReady(baseUrl, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(`${baseUrl}/api/health`, { cache: "no-store" });
      if (response.ok) {
        return;
      }
    } catch {
      // waiting for server warmup
    }
    await sleep(1_000);
  }
  throw new Error("Timed out waiting for health readiness.");
}

export function cookieFromResponse(response, cookieName) {
  const raw = response.headers.get("set-cookie") ?? "";
  const match = raw.match(new RegExp(`${cookieName}=([^;]+)`));
  return match?.[1] ?? "";
}

export function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}
