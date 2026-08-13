import { readFileSync } from "node:fs";
import { join } from "node:path";

const dashboard = readFileSync(join(process.cwd(), "src", "app", "dashboard", "page.tsx"), "utf8");
const journey = readFileSync(join(process.cwd(), "src", "components", "LearningJourney.tsx"), "utf8");
const requiredDashboardTokens = [
  'import LearningJourney from "@/components/LearningJourney";',
  'Your current mission',
  '<LearningJourney activeStage={journeyStage}',
  'title="My Progress"',
  'title="N5 curriculum pathway"',
  'const journeyStage =',
];
const failures = requiredDashboardTokens
  .filter((token) => !dashboard.includes(token))
  .map((token) => `Missing Phase 1 dashboard token: ${token}`);

if (!journey.includes('aria-label="Learning journey"')) {
  failures.push("LearningJourney must expose an accessible journey label.");
}
if (!journey.includes('activeStage: "baseline" | "gate" | "recovery" | "proof" | "release"')) {
  failures.push("LearningJourney must keep its typed progression states.");
}
if (failures.length) {
  console.error("Dashboard Phase 1 contract failed:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}
console.log("Dashboard Phase 1 contract passed.");
