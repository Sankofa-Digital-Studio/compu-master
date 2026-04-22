import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { normalizeStudentCode, type SubjectCode } from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import {
  getScriptUploadDirectory,
  listScriptUploads,
  saveInterventionEvent,
  saveScriptUpload,
  type ScriptUploadState,
} from "@/lib/interventionStore";
import { getTeacherAccess } from "@/lib/routeAuth";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".pdf",
  ".docx",
  ".txt",
  ".csv",
  ".md",
]);

function sanitizeSegment(value: string, fallback: string) {
  const clean = value.trim().replace(/[^a-zA-Z0-9_-]+/g, "-");
  return clean || fallback;
}

function getExtension(fileName: string) {
  const ext = path.extname(fileName).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext) ? ext : "";
}

function parseUploadKind(value: string | null): ScriptUploadState["uploadKind"] {
  switch ((value ?? "").trim()) {
    case "script_photo":
      return "script_photo";
    case "memo_rubric":
      return "memo_rubric";
    case "lecturer_comment":
      return "lecturer_comment";
    case "leak_tags":
      return "leak_tags";
    case "semester_review":
      return "semester_review";
    case "semester_marks":
      return "semester_marks";
    case "question_bank_archive":
      return "question_bank_archive";
    default:
      return "other";
  }
}

export async function GET(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const studentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const subjectCodeParam = request.nextUrl.searchParams.get("subjectCode");
  const assessmentCode = request.nextUrl.searchParams.get("assessmentCode")?.trim() ?? "";
  const uploadKind = parseUploadKind(request.nextUrl.searchParams.get("uploadKind"));

  const uploads = await listScriptUploads({
    studentCode: studentCode || undefined,
    subjectCode: subjectCodeParam
      ? (resolveSubjectCode(subjectCodeParam, null) as SubjectCode)
      : undefined,
    assessmentCode: assessmentCode || undefined,
    uploadKind:
      request.nextUrl.searchParams.get("uploadKind") === null ? undefined : uploadKind,
    limit: 200,
  });

  return NextResponse.json({ uploads });
}

export async function POST(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const form = await request.formData();
  const studentCode = normalizeStudentCode(String(form.get("studentCode") ?? ""));
  const subjectCodeInput = String(form.get("subjectCode") ?? "");
  const assessmentCode = String(form.get("assessmentCode") ?? "unspecified")
    .trim()
    .slice(0, 120);
  const note = String(form.get("note") ?? "");
  const uploadKind = parseUploadKind(String(form.get("uploadKind") ?? ""));

  if (!studentCode || !subjectCodeInput) {
    return NextResponse.json(
      { error: "studentCode and subjectCode are required" },
      { status: 400 }
    );
  }

  const files = form
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size > 0);
  if (!files.length) {
    return NextResponse.json({ error: "At least one file is required" }, { status: 400 });
  }

  const subjectCode = resolveSubjectCode(subjectCodeInput, null);
  const baseDir = getScriptUploadDirectory();
  const studentDir = path.join(
    baseDir,
    sanitizeSegment(subjectCode, "subject"),
    sanitizeSegment(studentCode, "student")
  );
  await mkdir(studentDir, { recursive: true });

  const savedUploads: ScriptUploadState[] = [];
  for (const file of files.slice(0, 8)) {
    if (file.size > MAX_FILE_BYTES) {
      continue;
    }

    const extension = getExtension(file.name || "");
    if (!extension) {
      continue;
    }

    const id = randomBytes(12).toString("hex");
    const safeName = sanitizeSegment(path.basename(file.name, extension), "upload");
    const persistedName = `${Date.now()}-${safeName}-${id}${extension}`;
    const absolutePath = path.join(studentDir, persistedName);
    const relativePath = path
      .relative(baseDir, absolutePath)
      .replaceAll("\\", "/");
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(absolutePath, bytes);

    const saved = await saveScriptUpload({
      id,
      uploadKind,
      studentCode,
      subjectCode,
      assessmentCode: assessmentCode || "unspecified",
      note,
      originalFileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      relativePath,
      uploadedAt: Date.now(),
      uploadedBy: "teacher",
    });
    savedUploads.push(saved.upload);
  }

  if (!savedUploads.length) {
    return NextResponse.json(
      { error: "No valid files were uploaded. Allowed: images, PDF, DOCX, TXT, CSV, MD." },
      { status: 400 }
    );
  }

  await saveInterventionEvent({
    eventName: "lecturer_upload_saved",
    actor: "teacher",
    studentCode,
    subjectCode,
    assessmentId: assessmentCode || null,
    metadata: {
      uploadKind,
      fileCount: savedUploads.length,
    },
  });

  return NextResponse.json({ uploads: savedUploads });
}
