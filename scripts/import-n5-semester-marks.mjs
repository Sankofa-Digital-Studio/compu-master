import { createHash } from "crypto";
import { mkdirSync } from "fs";
import path from "path";
import { DatabaseSync } from "node:sqlite";

const dataDir = process.env.INTERVENTION_DATA_DIR?.trim()
  ? path.resolve(process.env.INTERVENTION_DATA_DIR.trim())
  : path.join(process.cwd(), "data");
mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "intervention.db");
const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS identities (
    student_code TEXT NOT NULL,
    subject_code TEXT NOT NULL,
    allocated_number TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL DEFAULT '',
    active_device_id TEXT,
    last_verified_at INTEGER,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY(student_code, subject_code)
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS script_uploads (
    id TEXT PRIMARY KEY,
    student_code TEXT NOT NULL,
    subject_code TEXT NOT NULL,
    assessment_code TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    uploaded_at INTEGER NOT NULL
  );
`);

const semesterMarksUrl =
  process.env.SEMESTER_MARKS_URL?.trim() ??
  "https://drive.google.com/file/d/1uUuxWSphlvOqTJuP7jHLiHRa6bGezGLf/view?usp=drivesdk";
const uploadedBy = process.env.UPLOADED_BY?.trim() ?? "teacher";
const note =
  process.env.SEMESTER_MARKS_NOTE?.trim() ??
  "Semester marks baseline for N5. Use this before correction tasks and gate recovery.";

const n5Students = db
  .prepare(
    `
      SELECT student_code
      FROM identities
      WHERE subject_code = 'n5'
      ORDER BY allocated_number, student_code
    `
  )
  .all();

const fallbackN5Students = ["N5-N5001", "N5-N5002", "N5-N5003", "N5-N5004"];
const targetStudents = n5Students.length
  ? n5Students.map((row) => String(row.student_code))
  : fallbackN5Students;

const upsert = db.prepare(`
  INSERT INTO script_uploads (
    id, student_code, subject_code, assessment_code, payload_json, uploaded_at
  )
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id)
  DO UPDATE SET payload_json = excluded.payload_json, uploaded_at = excluded.uploaded_at
`);

function makeId(studentCode) {
  return createHash("sha256")
    .update(`semester_marks|n5|${studentCode}|${semesterMarksUrl}`)
    .digest("hex")
    .slice(0, 24);
}

let processed = 0;
for (const studentCode of targetStudents) {
  const uploadedAt = Date.now();
  const id = makeId(studentCode);
  const payload = {
    id,
    uploadKind: "semester_marks",
    studentCode,
    subjectCode: "n5",
    assessmentCode: "semester_marks",
    note,
    originalFileName: "N5_Semester_Marks.pdf",
    mimeType: "application/pdf",
    sizeBytes: 0,
    relativePath: `external/google-drive/${id}`,
    externalUrl: semesterMarksUrl,
    uploadedAt,
    uploadedBy,
  };

  upsert.run(
    payload.id,
    payload.studentCode,
    payload.subjectCode,
    payload.assessmentCode,
    JSON.stringify(payload),
    payload.uploadedAt
  );
  processed += 1;
}

console.log(`Imported or updated semester marks upload for ${processed} N5 students.`);
console.log(`Database: ${dbPath}`);
