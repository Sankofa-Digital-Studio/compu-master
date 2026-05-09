const requiredCodes = [
  "topic2_s1a_guide",
  "topic2_s1a_worked",
  "topic2_s1a_challenge",
  "topic2_s2a_guide",
  "topic2_s2a_worked",
  "topic2_s2a_challenge",
  "topic2_s2b_guide",
  "topic2_s2b_worked",
  "topic2_s2b_challenge",
  "topic4_s1a_guide",
  "topic4_s1a_worked",
  "topic4_s1a_challenge",
  "topic4_s1b_guide",
  "topic4_s1b_worked",
  "topic4_s1b_challenge",
  "topic4_s1c_guide",
  "topic4_s1c_worked",
  "topic4_s1c_challenge",
];

const fs = await import("node:fs/promises");
const text = await fs.readFile("src/lib/assessmentCodePresets.ts", "utf8");
const missing = requiredCodes.filter((code) => !text.includes(`value: "${code}"`));

if (missing.length > 0) {
  console.error("Topic lifecycle contract failed.");
  for (const code of missing) {
    console.error(`- missing preset code: ${code}`);
  }
  process.exit(1);
}

console.log("Topic lifecycle contract passed.");

