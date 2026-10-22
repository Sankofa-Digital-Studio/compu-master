import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";

const dbPath = path.resolve(process.cwd(), "data/intervention.db");

if (!fs.existsSync(dbPath)) {
  console.log(`[DB Clean] Database not found at ${dbPath}. Skipping.`);
  process.exit(0);
}

const db = new DatabaseSync(dbPath);

// 1. Purge metadata for passphrases and device bindings
db.prepare("DELETE FROM metadata WHERE meta_key LIKE 'student_passphrase:%'").run();
db.prepare("DELETE FROM metadata WHERE meta_key LIKE 'device_profile_%'").run();

// 2. Clear student active sessions
db.prepare("DELETE FROM student_sessions").run();

// 3. Reset transactional learner tables
db.prepare("DELETE FROM attempts").run();
db.prepare("DELETE FROM releases").run();
db.prepare("DELETE FROM profiles").run();
db.prepare("DELETE FROM support_assignments").run();
db.prepare("DELETE FROM intervention_events").run();

// 4. Canonical Initial Roster:
const initialRoster = [
  { studentCode: "N5-N5THOSO1", subjectCode: "n5", allocatedNumber: "N5THOSO1", firstName: "Ntula Otto", lastName: "Thoso" },
  { studentCode: "N5-N5MOKOTJO1", subjectCode: "n5", allocatedNumber: "N5MOKOTJO1", firstName: "Tokelo", lastName: "Mokotjo" },
  { studentCode: "N5-N5LESENYEHO1", subjectCode: "n5", allocatedNumber: "N5LESENYEHO1", firstName: "Relebohile", lastName: "Lesenyeho" },
  { studentCode: "N5-N5NKALUSE1", subjectCode: "n5", allocatedNumber: "N5NKALUSE1", firstName: "Lebohang", lastName: "Nkaluse" },
  { studentCode: "N5-N5KGWARE1", subjectCode: "n5", allocatedNumber: "N5KGWARE1", firstName: "Reabetswe", lastName: "Kgware" },
  { studentCode: "N5-N5HLELISI1", subjectCode: "n5", allocatedNumber: "N5HLELISI1", firstName: "Refilwe", lastName: "Hlelisi" },
  { studentCode: "N6-N6OTTO1", subjectCode: "n6", allocatedNumber: "N6OTTO1", firstName: "Mr", lastName: "Otto" },
  { studentCode: "CAT-CATOTTO1", subjectCode: "cat", allocatedNumber: "CATOTTO1", firstName: "Mr", lastName: "Otto" },
  { studentCode: "CAT-CATTSHEPANG1", subjectCode: "cat", allocatedNumber: "CATTSHEPANG1", firstName: "Tshepang", lastName: "Learner" },
];

const updateStmt = db.prepare(`
  UPDATE identities 
  SET allocated_number = ?, 
      first_name = ?, 
      last_name = ?, 
      active_device_id = NULL, 
      last_verified_at = NULL 
  WHERE student_code = ? AND subject_code = ?
`);

for (const student of initialRoster) {
  updateStmt.run(
    student.allocatedNumber,
    student.firstName,
    student.lastName,
    student.studentCode,
    student.subjectCode
  );
}

const identities = db.prepare("SELECT student_code, subject_code, allocated_number, first_name, last_name, active_device_id, last_verified_at FROM identities").all();

console.log("=== SANKOFA DIGITAL EDU_LABS: DATABASE RESET & CLEAN COMPLETE ===");
console.log(`All passphrases and device bindings purged.`);
console.log(`Total identities restored to canonical initial codes: ${identities.length}`);
for (const id of identities) {
  console.log(` - [${id.subject_code}] ${id.student_code} | ${id.first_name} ${id.last_name} -> Initial Code: ${id.allocated_number} (Device: ${id.active_device_id ?? "NONE"})`);
}
db.close();
