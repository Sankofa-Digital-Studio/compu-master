#!/usr/bin/env node

import { performance } from "node:perf_hooks";

const DEFAULT_TIMEOUT_MS = 8000;

function printHelp() {
  console.log(`Agent uptime and readiness check

Usage:
  node scripts/agent-uptime-check.mjs --url http://localhost:3000
  node scripts/agent-uptime-check.mjs --url https://example.vercel.app --timeout 12000
  node scripts/agent-uptime-check.mjs --help

Options:
  --url <url>       Base URL to check. Defaults to http://localhost:3000
  --timeout <ms>    Request timeout in milliseconds. Defaults to ${DEFAULT_TIMEOUT_MS}
  --json            Print JSON only
  --help            Show this help

Checks:
  - GET /
  - GET /api/health
  - response status
  - response time
  - storage mode when /api/health returns it
  - Windows/Vercel certificate and environment hints
`);
}

function parseArgs(argv) {
  const args = {
    url: "http://localhost:3000",
    timeout: DEFAULT_TIMEOUT_MS,
    json: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else if (arg === "--json") {
      args.json = true;
    } else if (arg === "--url") {
      args.url = argv[index + 1] ?? args.url;
      index += 1;
    } else if (arg.startsWith("--url=")) {
      args.url = arg.slice("--url=".length);
    } else if (arg === "--timeout") {
      args.timeout = Number(argv[index + 1] ?? args.timeout);
      index += 1;
    } else if (arg.startsWith("--timeout=")) {
      args.timeout = Number(arg.slice("--timeout=".length));
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (!Number.isFinite(args.timeout) || args.timeout <= 0) {
    throw new Error("--timeout must be a positive number");
  }

  return args;
}

function joinUrl(baseUrl, path) {
  const url = new URL(baseUrl);
  url.pathname = path;
  url.search = "";
  url.hash = "";
  return url.toString();
}

async function fetchWithTiming(url, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = performance.now();

  try {
    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json,text/html;q=0.9,*/*;q=0.8" },
    });
    const elapsedMs = Math.round(performance.now() - startedAt);
    const text = await response.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }

    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      elapsedMs,
      contentType: response.headers.get("content-type") ?? "",
      json,
      bodyPreview: text.slice(0, 160),
    };
  } catch (error) {
    const elapsedMs = Math.round(performance.now() - startedAt);
    return {
      ok: false,
      status: 0,
      statusText: error instanceof Error ? error.message : "request_failed",
      elapsedMs,
      contentType: "",
      json: null,
      bodyPreview: "",
    };
  } finally {
    clearTimeout(timeout);
  }
}

function buildWarnings(baseUrl, checks) {
  const warnings = [];
  const isVercel = /\.vercel\.app/i.test(baseUrl);
  const health = checks.find((check) => check.path === "/api/health");

  if (isVercel && process.platform === "win32" && process.env.NODE_OPTIONS !== "--use-system-ca") {
    warnings.push(
      "Windows Vercel CLI certificate validation can fail; use NODE_OPTIONS=--use-system-ca when deploy commands report certificate errors."
    );
  }

  if (!health?.result.ok) {
    warnings.push("/api/health did not return an OK response. Check app boot, environment variables, and storage configuration.");
  }

  if (health?.result.json && typeof health.result.json === "object") {
    const storageMode = health.result.json.storageMode ?? health.result.json.storage ?? null;
    if (storageMode) {
      warnings.push(`Health endpoint reports storage mode: ${storageMode}.`);
    }
  }

  const slowChecks = checks.filter((check) => check.result.elapsedMs > 3000);
  if (slowChecks.length) {
    warnings.push(`Slow response detected: ${slowChecks.map((check) => `${check.path} ${check.result.elapsedMs}ms`).join(", ")}.`);
  }

  return warnings;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const baseUrl = new URL(args.url).toString();
  const paths = ["/", "/api/health"];
  const checks = [];

  for (const path of paths) {
    const url = joinUrl(baseUrl, path);
    const result = await fetchWithTiming(url, args.timeout);
    checks.push({ path, url, result });
  }

  const warnings = buildWarnings(baseUrl, checks);
  const ok = checks.every((check) => check.result.ok);
  const report = {
    ok,
    baseUrl,
    checkedAt: new Date().toISOString(),
    checks,
    warnings,
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = ok ? 0 : 1;
    return;
  }

  console.log(`Uptime check: ${ok ? "PASS" : "FAIL"} ${baseUrl}`);
  for (const check of checks) {
    console.log(
      `- ${check.path}: ${check.result.status || "ERR"} ${check.result.statusText} in ${check.result.elapsedMs}ms`
    );
  }
  if (warnings.length) {
    console.log("Warnings:");
    for (const warning of warnings) {
      console.log(`- ${warning}`);
    }
  }

  process.exitCode = ok ? 0 : 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
