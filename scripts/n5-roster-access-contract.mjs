import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const store = readFileSync(join(root, "src", "lib", "interventionStore.ts"), "utf8");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const expectedN5 = [
  ["N5THOSO1", "Ntula Otto", "Thoso"],
  ["N5MOKOTJO1", "Tokelo", "Mokotjo"],
  ["N5LESENYEHO1", "Relebohile", "Lesenyeho"],
  ["N5NKALUSE1", "Lebohang", "Nkaluse"],
  ["N5KGWARE1", "Reabetswe", "Kgware"],
  ["N5HLELISI1", "Refilwe", "Hlelisi"],
];
const expectedCat = ["CATTSHEPANG1", "Tshepang", "Learner"];
const failures = [];
for (const [code, firstName, lastName] of expectedN5) {
  for (const token of [code, firstName, lastName]) {
    if (!store.includes(token)) failures.push(`Missing N5 roster token: ${token}`);
  }
}
for (const token of expectedCat) {
  if (!store.includes(token)) failures.push("Missing CAT learner roster token: " + token);
}
if (!store.includes('{ subjectCode: "cat", allocatedNumber: "CATTSHEPANG1", firstName: "Tshepang", lastName: "Learner" }')) {
  failures.push("Default CAT roster must include Tshepang Learner with CATTSHEPANG1.");
}
const n5RosterEntries = store.match(/\{ subjectCode: "n5", allocatedNumber: "[^"]+", firstName: "[^"]+", lastName: "[^"]+" \}/g) ?? [];
if (n5RosterEntries.length !== expectedN5.length) {
  failures.push(`Default N5 roster must contain exactly six N5 identities; found ${n5RosterEntries.length}.`);
}
if (store.includes("N5OTTO1")) {
  failures.push("Old N5OTTO1 access code must not remain in the default N5 roster.");
}
if (!store.includes('DEFAULT_ROSTER_META_KEY = "default_roster_seeded_v3"')) {
  failures.push("Default roster seed key must be bumped so existing stores refresh.");
}
if (!store.includes("DELETE FROM identities") || !store.includes("DELETE FROM student_sessions") || !store.includes("n5RosterCodes")) {
  failures.push("N5 roster seeding must remove non-approved N5 identities and sessions.");
}
if (pkg.scripts["test:n5-roster-access"] !== "node scripts/n5-roster-access-contract.mjs") {
  failures.push("package.json must expose test:n5-roster-access.");
}
if (failures.length) {
  console.error("N5 roster access contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("N5 roster access contract passed: six approved N5 profiles and unique access codes are enforced.");
