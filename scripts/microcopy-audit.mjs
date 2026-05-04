import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "src", "app");
const failures = [];

const checks = [
  {
    label: "Use one label for details drawers",
    pattern: /\bMore Details\b/g,
    message: 'Use "More details" (sentence case) only.',
  },
  {
    label: "No legacy gate term",
    pattern: /\bexam[-\s]?start[-\s]?gate\b/gi,
    message: 'Use "Active gate" language for learner-facing copy.',
  },
  {
    label: "Avoid shouting headings in sentence copy",
    pattern: /\b(RECOVERY|RESOURCES|SUPPORT)\b/g,
    message: "Use sentence case in running copy.",
  },
];

function walk(dir) {
  const entries = readdirSync(dir);
  for (const entry of entries) {
    const absolute = join(dir, entry);
    const stats = statSync(absolute);
    if (stats.isDirectory()) {
      walk(absolute);
      continue;
    }
    if (!absolute.endsWith(".tsx") && !absolute.endsWith(".ts")) {
      continue;
    }
    const body = readFileSync(absolute, "utf8");
    const rel = absolute.replace(process.cwd() + "\\", "");
    const lines = body.split(/\r?\n/);
    for (const check of checks) {
      for (let index = 0; index < lines.length; index += 1) {
        if (check.pattern.test(lines[index])) {
          failures.push(`${rel}:${index + 1} - ${check.message}`);
        }
        check.pattern.lastIndex = 0;
      }
    }
  }
}

walk(root);

if (failures.length) {
  console.error("Microcopy audit failed:\n");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("Microcopy audit passed.");
