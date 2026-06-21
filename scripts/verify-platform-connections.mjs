#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const EXPECTED_SUPABASE_REF = "mwmijgovvfwezuypvmtc";

function parseArgs(argv) {
  return {
    strict: argv.includes("--strict"),
    json: argv.includes("--json"),
    help: argv.includes("--help") || argv.includes("-h"),
  };
}

function printHelp() {
  console.log(`Platform connection verifier

Usage:
  node scripts/verify-platform-connections.mjs
  node scripts/verify-platform-connections.mjs --strict
  node scripts/verify-platform-connections.mjs --json

Checks Git remote, Vercel link metadata, Supabase project link metadata, and
required environment variable presence. Secrets are never printed.
`);
}

function gitRemote() {
  try {
    return execFileSync("git", ["remote", "get-url", "origin"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function readJson(relativePath) {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), relativePath), "utf8"));
  } catch {
    return null;
  }
}

function readText(relativePath) {
  try {
    return readFileSync(path.join(process.cwd(), relativePath), "utf8").trim();
  } catch {
    return "";
  }
}

function envPresent(name) {
  return Boolean(process.env[name]?.trim());
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const vercel = readJson(".vercel/project.json");
  const linkedSupabaseRef = readText("supabase/.temp/project-ref");
  const checks = [
    {
      id: "git-origin",
      ok: /^https:\/\/github\.com\//i.test(gitRemote()),
      detail: gitRemote() || "missing",
      required: true,
    },
    {
      id: "vercel-link",
      ok: Boolean(vercel?.projectId && vercel?.orgId),
      detail: vercel?.projectName ?? "missing .vercel/project.json",
      required: true,
    },
    {
      id: "supabase-config",
      ok: existsSync(path.join(process.cwd(), "supabase/config.toml")),
      detail: "supabase/config.toml",
      required: true,
    },
    {
      id: "supabase-project-link",
      ok: linkedSupabaseRef === EXPECTED_SUPABASE_REF,
      detail: linkedSupabaseRef || "not linked",
      required: true,
    },
    {
      id: "supabase-public-env",
      ok: envPresent("NEXT_PUBLIC_SUPABASE_URL") && envPresent("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
      detail: "URL and publishable key " +
        (envPresent("NEXT_PUBLIC_SUPABASE_URL") && envPresent("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")
          ? "present"
          : "missing"),
      required: true,
    },
    {
      id: "supabase-server-env",
      ok: envPresent("SUPABASE_SERVICE_ROLE_KEY") && envPresent("SUPABASE_DB_URL"),
      detail: "server key and DB URL " +
        (envPresent("SUPABASE_SERVICE_ROLE_KEY") && envPresent("SUPABASE_DB_URL") ? "present" : "missing"),
      required: true,
    },
  ];

  const ready = checks.filter((check) => check.required).every((check) => check.ok);
  const report = {
    ready,
    checkedAt: new Date().toISOString(),
    expectedSupabaseProjectRef: EXPECTED_SUPABASE_REF,
    checks,
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Platform connections: ${ready ? "READY" : "PENDING"}`);
    for (const check of checks) {
      console.log(`- ${check.ok ? "PASS" : "PENDING"} ${check.id}: ${check.detail}`);
    }
  }

  if (args.strict && !ready) {
    process.exitCode = 1;
  }
}

main();
