import { existsSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = join(process.cwd(), "data", "intervention.db");
if (!existsSync(dbPath)) {
  console.log("No local intervention.db found; runtime roster will seed on first app start.");
  process.exit(0);
}

const now = Date.now();
const roster = [
  ["N5-N5THOSO1", "n5", "N5THOSO1", "Ntula Otto", "Thoso"],
  ["N5-N5MOKOTJO1", "n5", "N5MOKOTJO1", "Tokelo", "Mokotjo"],
  ["N5-N5LESENYEHO1", "n5", "N5LESENYEHO1", "Relebohile", "Lesenyeho"],
  ["N5-N5NKALUSE1", "n5", "N5NKALUSE1", "Lebohang", "Nkaluse"],
  ["N5-N5KGWARE1", "n5", "N5KGWARE1", "Reabetswe", "Kgware"],
  ["N5-N5HLELISI1", "n5", "N5HLELISI1", "Refilwe", "Hlelisi"],
];
const db = new DatabaseSync(dbPath);
const allowed = roster.map(([studentCode]) => studentCode);
const placeholders = allowed.map(() => "?").join(", ");
db.exec("BEGIN IMMEDIATE TRANSACTION");
try {
  db.prepare(`DELETE FROM identities WHERE subject_code = 'n5' AND student_code NOT IN (${placeholders})`).run(...allowed);
  db.prepare(`DELETE FROM student_sessions WHERE subject_code = 'n5' AND student_code NOT IN (${placeholders})`).run(...allowed);
  const upsert = db.prepare(`
    INSERT INTO identities (student_code, subject_code, allocated_number, first_name, last_name, active_device_id, last_verified_at, updated_at)
    VALUES (?, ?, ?, ?, ?, NULL, NULL, ?)
    ON CONFLICT(student_code, subject_code) DO UPDATE SET
      allocated_number = excluded.allocated_number,
      first_name = excluded.first_name,
      last_name = excluded.last_name,
      updated_at = excluded.updated_at
  `);
  for (const row of roster) upsert.run(...row, now);
  db.prepare("INSERT OR REPLACE INTO metadata (meta_key, meta_value) VALUES (?, ?)").run("default_roster_seeded_v3", String(now));
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}
const rows = db.prepare("SELECT student_code, allocated_number, first_name, last_name FROM identities WHERE subject_code = 'n5' ORDER BY allocated_number").all();
console.log(JSON.stringify(rows, null, 2));

