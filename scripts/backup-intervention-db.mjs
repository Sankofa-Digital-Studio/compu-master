import { copyFile, mkdir, access } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const source = path.join(root, "data", "intervention.db");
const destinationDir = path.join(root, "output", "backups");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const destination = path.join(destinationDir, `intervention-${stamp}.db`);

await access(source);
await mkdir(destinationDir, { recursive: true });
await copyFile(source, destination);

console.log(`Backup created: ${destination}`);
