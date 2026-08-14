import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const requireToken = (content, token, file) => {
  if (!content.includes(token)) throw new Error(`${file} is missing ${token}`);
};

const serverKey = read("src/lib/comptiaModuleTwo.ts");
const publicContent = read("src/lib/comptiaModuleTwoContent.ts");
const route = read("src/app/api/comptia/module-two/route.ts");
const mission = read("src/components/ComptiaModuleTwoMission.tsx");
const guide = read("docs/comptia-module2-lecturer-guide.md");
const audit = read("docs/comptia-module3-source-audit.md");

requireToken(serverKey, 'import "server-only"', "server key");
requireToken(serverKey, "closestDistractor", "server key");
if (publicContent.includes("correct:")) throw new Error("public Module 2 content must not include answer-key fields");
["checkRateLimit", "isSameOriginWrite", "integrityTag"].forEach((token) => requireToken(route, token, "Module 2 route"));
["Checking reasoning", "progressbar"].forEach((token) => requireToken(mission, token, "Module 2 mission"));
["Known", "Inferred", "Guessed"].forEach((token) => requireToken(publicContent, token, "Module 2 content"));
["Marking protocol", "SCALE_OVER_PURPOSE", "Practice telemetry"].forEach((token) => requireToken(guide, token, "lecturer guide"));
requireToken(audit, "learner release blocked", "Module 3 audit");
console.log("CompTIA Module 2 onboarding contract passed.");

