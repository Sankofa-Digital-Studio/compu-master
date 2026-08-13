#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const requiredFiles = [
  "docs/system-application-handoff/agent-operating-system.md",
  "docs/system-application-handoff/platform-architecture-critic-loop.md",
  "src/lib/educationPlatform.ts",
  "supabase/config.toml",
  "supabase/.gitignore",
  "supabase/migrations/20260521000000_education_intervention_platform.sql",
  "subjects/README.md",
  "subjects/ebm6/manifest.md",
  "subjects/fan4/manifest.md",
  "subjects/nscmath12/manifest.md",
];

const requiredSubjectCodes = [
  "computer-practice",
  "financial-accounting-n4",
  "ebm-n6",
  "nsc-mathematics-grade-12",
];

const requiredPhrases = [
  "shared-engine",
  "isolated-subject",
  "ELIM 15",
  "ELIM 18",
  "Level 4",
  "Level 5",
  "Independent Examination Board",
  "Agent required:",
];

function read(relativePath) {
  return readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function main() {
  for (const file of requiredFiles) {
    assert(existsSync(path.join(process.cwd(), file)), `Missing required architecture file: ${file}`);
  }

  const platform = read("src/lib/educationPlatform.ts");
  for (const code of requiredSubjectCodes) {
    assert(platform.includes(code), `Platform registry is missing subject environment: ${code}`);
  }
  assert(/allowIeb:\s*true/.test(platform), "NSC Mathematics must explicitly allow IEB.");
  assert(/allowIeb:\s*false/.test(platform), "Non-NSC subjects must explicitly block IEB.");

  const critic = read("docs/system-application-handoff/platform-architecture-critic-loop.md");
  for (const phrase of requiredPhrases) {
    assert(critic.includes(phrase), `Critic loop is missing required phrase: ${phrase}`);
  }

  const migration = read("supabase/migrations/20260521000000_education_intervention_platform.sql");
  const supabaseIgnore = read("supabase/.gitignore");
  for (const ignored of [".temp", ".env"]) {
    assert(supabaseIgnore.includes(ignored), `Supabase ignore file must protect ${ignored}.`);
  }
  for (const table of [
    "subject_streams",
    "learner_profiles",
    "learner_attempts",
    "source_artifacts",
    "agent_handoffs",
  ]) {
    assert(migration.includes(table), `Supabase migration missing table: ${table}`);
    assert(
      migration.includes(`alter table public.${table} enable row level security`),
      `Supabase migration must enable RLS for ${table}`
    );
    assert(
      migration.includes(`revoke all on table public.${table} from anon, authenticated`),
      `Supabase migration must keep Data API roles closed for ${table}`
    );
  }

  for (const subject of ["ebm6", "fan4", "nscmath12"]) {
    const manifest = read(`subjects/${subject}/manifest.md`);
    assert(manifest.includes("ChatGPT/Codex Handoff Block"), `${subject} manifest missing handoff block.`);
    assert(manifest.includes("ELIM 15 -> ELIM 18 -> Level 4 -> Level 5"), `${subject} manifest missing progression.`);
  }

  console.log("Platform architecture contract passed.");
}

main();
