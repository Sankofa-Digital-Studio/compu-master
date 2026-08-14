import { readFileSync } from "node:fs";
import { join } from "node:path";

const files = [
  "src/lib/comptiaAplusOnboarding.ts",
  "src/components/ComptiaModuleOneMission.tsx",
  "src/app/comptia/page.tsx",
  "docs/comptia-module1-lecturer-guide.md",
].map((file) => readFileSync(join(process.cwd(), file), "utf8"));
const required = ["COMMAND_WORD", "EVIDENCE_FIRST", "SAFE_SEQUENCE", "ONE_CHANGE_RULE", "Known", "Inferred", "Guessed", "Module 1 controlled mission", "Marking protocol"];
const combined = files.join("\n");
const missing = required.filter((token) => !combined.includes(token));
if (missing.length) {
  console.error(`CompTIA Module 1 onboarding contract failed: ${missing.join(", ")}`);
  process.exit(1);
}
console.log("CompTIA Module 1 onboarding contract passed.");
