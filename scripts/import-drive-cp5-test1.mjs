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
  CREATE TABLE IF NOT EXISTS script_uploads (
    id TEXT PRIMARY KEY,
    student_code TEXT NOT NULL,
    subject_code TEXT NOT NULL,
    assessment_code TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    uploaded_at INTEGER NOT NULL
  );
`);

const students = [
  { studentCode: "N5-N5001", studentName: "Bohlokwa" },
  { studentCode: "N5-N5002", studentName: "Naledi" },
];

const questionPaper = [
  ["IMG_20260422_231836.jpg", "https://drive.google.com/file/d/116pqsvE9D00UODiDzK2SEba_C2lWLwoW/view?usp=drivesdk"],
  ["IMG_20260422_231827.jpg", "https://drive.google.com/file/d/1bu3eI-twU2D-gghyHdiIm5s62SM-S3p9/view?usp=drivesdk"],
  ["IMG_20260422_231912.jpg", "https://drive.google.com/file/d/1-8hCBFshoa6kOkjKXIDHkEw2DGe14GTY/view?usp=drivesdk"],
  ["IMG_20260422_231918.jpg", "https://drive.google.com/file/d/1xwYkxWG9l9EgdA6MOUHXafkzXNt89QnJ/view?usp=drivesdk"],
  ["IMG_20260422_231928.jpg", "https://drive.google.com/file/d/1HJIkBzz60D9Dnw7jC-V54ANRw_3LXQ5J/view?usp=drivesdk"],
  ["IMG_20260422_231932.jpg", "https://drive.google.com/file/d/1WQnrjwaj1kVgpu7xwoXTEPTzcZSBE0t0/view?usp=drivesdk"],
];

const memoRubric = [
  ["IMG_20260422_225043.jpg", "https://drive.google.com/file/d/1yyLv1TzyfxwIuCWSILmmkflYc9Iy0jLF/view?usp=drivesdk"],
  ["IMG_20260422_225059.jpg", "https://drive.google.com/file/d/1kesAT_vrXegsUe2efdeVAtngwLnaQSGi/view?usp=drivesdk"],
  ["IMG_20260422_225118.jpg", "https://drive.google.com/file/d/1OTqF5t8cnwFJtOBPOy8dasrZaaE6sh1m/view?usp=drivesdk"],
  ["IMG_20260422_225129.jpg", "https://drive.google.com/file/d/1EOzVtimLmL6HTXFGZn_l2z90eyP-5GqR/view?usp=drivesdk"],
  ["IMG_20260422_225138.jpg", "https://drive.google.com/file/d/1EIbUtyb9eH-K3dFzZs_MnEbIYha-xjnp/view?usp=drivesdk"],
  ["IMG_20260422_225143.jpg", "https://drive.google.com/file/d/1Hpp7XcNmkkKgN5PcAj7OhAKaZML1uYJN/view?usp=drivesdk"],
  ["IMG_20260422_225152.jpg", "https://drive.google.com/file/d/19N-1xWauoz9Z4PcdQW6M3vKSj-3wGK55/view?usp=drivesdk"],
  ["IMG_20260422_225157.jpg", "https://drive.google.com/file/d/12m3CKjT2Idk_XNgWnecK780_FMTTkKbH/view?usp=drivesdk"],
  ["IMG_20260422_225208.jpg", "https://drive.google.com/file/d/11WMC_KFyVvvUJHyDeJZK1JJqhXQM49m4/view?usp=drivesdk"],
  ["IMG_20260422_225218.jpg", "https://drive.google.com/file/d/11lrnjBl1H88_QkYdEAk6pbTYBCA19Qas/view?usp=drivesdk"],
];

const semesterMarkSheet = [
  ["IMG_20260422_232712.jpg", "https://drive.google.com/file/d/1uUuxWSphlvOqTJuP7jHLiHRa6bGezGLf/view?usp=drivesdk"],
];

const studentAnswers = {
  "N5-N5001": [
    ["IMG_20260422_232402.jpg", "https://drive.google.com/file/d/1i9sBJnLnLYrPoarOp91iM1RvdV6C9Mxp/view?usp=drivesdk"],
    ["IMG_20260422_232417.jpg", "https://drive.google.com/file/d/13OEm-EG321B_4cUKtuKd8N2TFl5Bifyt/view?usp=drivesdk"],
    ["IMG_20260422_232423.jpg", "https://drive.google.com/file/d/191pSe2pi3eCEIaoSGR6MeQwx1aANkm4u/view?usp=drivesdk"],
    ["IMG_20260422_232427.jpg", "https://drive.google.com/file/d/1fr950RH3bR16yA1zcX_nipvnr7BMWKh8/view?usp=drivesdk"],
    ["IMG_20260422_232529.jpg", "https://drive.google.com/file/d/1La651LP4kLURbMVDWmp-_yfWscE9iCzw/view?usp=drivesdk"],
  ],
  "N5-N5002": [
    ["IMG_20260422_232222.jpg", "https://drive.google.com/file/d/1J7LUe-zIes9U8rqk4QFhiIrIGfEwG2CW/view?usp=drivesdk"],
    ["IMG_20260422_232235.jpg", "https://drive.google.com/file/d/17BDuV2BsuA15zqZeeRb4qNUBYiCtBIlZ/view?usp=drivesdk"],
    ["IMG_20260422_232241.jpg", "https://drive.google.com/file/d/14tbRzfBtFthgjOd3pwHpVgqNdjOgvnp8/view?usp=drivesdk"],
    ["IMG_20260422_232248.jpg", "https://drive.google.com/file/d/1dYZlwwHg7uN5L4CFl6lu5qmgwJ1eHuZg/view?usp=drivesdk"],
    ["IMG_20260422_232255.jpg", "https://drive.google.com/file/d/1hgQzVMw_a-cKB_XIpPFkmI5EsNdpa-xU/view?usp=drivesdk"],
    ["IMG_20260422_232301.jpg", "https://drive.google.com/file/d/1oZvTxEt6Bce1qFJLXyrdkW6Utv1lC8i1/view?usp=drivesdk"],
    ["IMG_20260422_232309.jpg", "https://drive.google.com/file/d/1jRewjBwcr7BdOK6JHlLTvdmHcAzWhkeE/view?usp=drivesdk"],
    ["IMG_20260422_232315.jpg", "https://drive.google.com/file/d/1OhfZ7VaSTylRi_oU3b2JWPs18Ym3o3wP/view?usp=drivesdk"],
  ],
};

function toId(parts) {
  return createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 24);
}

function toUpload(studentCode, uploadKind, originalFileName, externalUrl, note) {
  const now = Date.now();
  const id = toId([studentCode, "n5", "test_1", uploadKind, originalFileName, externalUrl]);
  return {
    id,
    uploadKind,
    studentCode,
    subjectCode: "n5",
    assessmentCode: "test_1",
    note,
    originalFileName,
    mimeType: "image/jpeg",
    sizeBytes: 0,
    relativePath: `external/google-drive/${id}`,
    externalUrl,
    uploadedAt: now,
    uploadedBy: "teacher",
  };
}

const upsert = db.prepare(`
  INSERT INTO script_uploads (
    id, student_code, subject_code, assessment_code, payload_json, uploaded_at
  )
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id)
  DO UPDATE SET payload_json = excluded.payload_json, uploaded_at = excluded.uploaded_at
`);

let imported = 0;
for (const student of students) {
  const studentCode = student.studentCode;

  for (const [name, url] of questionPaper) {
    const upload = toUpload(
      studentCode,
      "other",
      name,
      url,
      "CP N5 Test 1 question paper image from Google Drive (MTBS/NATED/Computer_Practice_N5/Test_1/Question Paper)."
    );
    upsert.run(upload.id, upload.studentCode, upload.subjectCode, upload.assessmentCode, JSON.stringify(upload), upload.uploadedAt);
    imported += 1;
  }

  for (const [name, url] of memoRubric) {
    const upload = toUpload(
      studentCode,
      "memo_rubric",
      name,
      url,
      "CP N5 Test 1 memo/rubric image from Google Drive (MTBS/NATED/Computer_Practice_N5/Test_1/Memo)."
    );
    upsert.run(upload.id, upload.studentCode, upload.subjectCode, upload.assessmentCode, JSON.stringify(upload), upload.uploadedAt);
    imported += 1;
  }

  for (const [name, url] of semesterMarkSheet) {
    const upload = toUpload(
      studentCode,
      "lecturer_comment",
      name,
      url,
      "Semester marks sheet snapshot with Assignment/Test weights."
    );
    upsert.run(upload.id, upload.studentCode, upload.subjectCode, upload.assessmentCode, JSON.stringify(upload), upload.uploadedAt);
    imported += 1;
  }

  for (const [name, url] of studentAnswers[studentCode] ?? []) {
    const upload = toUpload(
      studentCode,
      "script_photo",
      name,
      url,
      `Student answer script image for ${student.studentName} (CP N5 Test 1).`
    );
    upsert.run(upload.id, upload.studentCode, upload.subjectCode, upload.assessmentCode, JSON.stringify(upload), upload.uploadedAt);
    imported += 1;
  }
}

console.log(`Imported/updated ${imported} Test_1 linked upload records into ${dbPath}`);
