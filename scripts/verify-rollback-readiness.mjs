import { readdir, access } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const backupDir = path.join(root, "output", "backups");

await access(backupDir);
const files = (await readdir(backupDir))
  .filter((name) => name.endsWith(".db"))
  .sort()
  .reverse();

if (files.length === 0) {
  throw new Error("No DB backups found for rollback readiness.");
}

const latest = path.join(backupDir, files[0]);
console.log(`Rollback readiness OK. Latest backup: ${latest}`);
