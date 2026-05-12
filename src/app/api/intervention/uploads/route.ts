import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { normalizeStudentCode, type SubjectCode } from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { isAllowedAssessmentCode } from "@/lib/assessmentCodePresets";
import {
  getTopicSectionState,
  getScriptUploadDirectory,
  listScriptUploads,
  saveInterventionEvent,
  setTopicSectionState,
  saveScriptUpload,
  type ScriptUploadState,
} from "@/lib/interventionStore";
import { getTeacherAccess } from "@/lib/routeAuth";
import {
  TOPIC1_CODE,
  TOPIC2_CODE,
  TOPIC4_CODE,
  TOPIC4_REQUIRED_ARTIFACTS,
  buildTopicSectionSnapshot,
  inferTopicArtifactTypeFromAssessmentCode,
  inferTopic1SectionCode,
  inferTopic2SectionCode,
  inferTopic4SectionCode,
  inferTopicArtifactTypeFromFileName,
  type TopicContentState,
} from "@/lib/topicContentLifecycle";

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

function buildGeneratedCorrectionGuide(input: {
  subjectCode: SubjectCode;
  assessmentCode: string;
  sourceFiles: string[];
  lecturerNote: string;
}) {
  const sourceList = input.sourceFiles.length
    ? input.sourceFiles.map((fileName) => `- ${fileName}`).join("\n")
    : "- No source files listed";
  const noteBlock = input.lecturerNote.trim()
    ? `\n## Lecturer Notes\n${input.lecturerNote.trim()}\n`
    : "";

  return `# ${input.subjectCode.toUpperCase()} ${input.assessmentCode} Correction Guide

## Assessment Pack Sources
${sourceList}

## What Students Must Do
1. Read the question paper fully before touching the keyboard.
2. Follow the memo and rubric sequence exactly.
3. Execute required tabs, formulas, and output checks before submission.
4. Compare final output against memo requirements, then correct errors.

## Lecturer Marking Lens
- Instruction-following accuracy
- Method correctness and process control
- Formula and output validation
- Evidence quality (screenshots/files/labels)

## Recommended Recovery Flow
1. Redo weak questions in strict memo order.
2. Re-run only incorrect Excel formulas and verify cell references.
3. Complete one timed correction cycle without prompts.
4. Log recurring leak tags and assign targeted follow-up drills.
${noteBlock}
## Archive Rationale
This assessment was included to improve exam transfer: instruction control, tool-location confidence, method accuracy, and timed execution discipline.
`;
}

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
  const assessmentCode = String(form.get("assessmentCode") ?? "")
    .trim()
    .slice(0, 120);
  const note = String(form.get("note") ?? "");
  const uploadKind = parseUploadKind(String(form.get("uploadKind") ?? ""));
  const requestedContentState = String(form.get("contentState") ?? "")
    .trim()
    .toLowerCase() as TopicContentState;
  const autoGenerateCorrections =
    String(form.get("autoGenerateCorrections") ?? "").trim().toLowerCase() === "true";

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
  if (!assessmentCode || !isAllowedAssessmentCode(subjectCode, assessmentCode)) {
    return NextResponse.json(
      { error: "assessmentCode must be selected from the approved list for this stream." },
      { status: 400 }
    );
  }
  const validFiles = files.slice(0, 8).filter((file) => {
    if (file.size > MAX_FILE_BYTES) {
      return false;
    }
    return Boolean(getExtension(file.name || ""));
  });
  if (!validFiles.length) {
    return NextResponse.json(
      { error: "No valid files were uploaded. Allowed: images, PDF, DOCX, TXT, CSV, MD." },
      { status: 400 }
    );
  }
  const baseDir = getScriptUploadDirectory();
  const studentDir = path.join(
    baseDir,
    sanitizeSegment(subjectCode, "subject"),
    sanitizeSegment(studentCode, "student")
  );
  await mkdir(studentDir, { recursive: true });

  const savedUploads: ScriptUploadState[] = [];
  const sourceFileNames: string[] = [];
  const inferredTopic4SectionCode = inferTopic4SectionCode(assessmentCode);
  const inferredTopic2SectionCode = inferTopic2SectionCode(assessmentCode);
  const inferredTopic1SectionCode = inferTopic1SectionCode(assessmentCode);
  const topicCode = inferredTopic4SectionCode
    ? TOPIC4_CODE
    : inferredTopic2SectionCode
      ? TOPIC2_CODE
      : inferredTopic1SectionCode
        ? TOPIC1_CODE
        : undefined;
  const sectionCode =
    inferredTopic4SectionCode ?? inferredTopic2SectionCode ?? inferredTopic1SectionCode ?? undefined;
  const sectionState = topicCode && sectionCode
    ? await getTopicSectionState(topicCode, sectionCode, subjectCode)
    : null;
  const contentState: TopicContentState | undefined =
    topicCode && sectionCode
      ? requestedContentState === "released" ||
        requestedContentState === "ready_for_review" ||
        requestedContentState === "draft"
        ? requestedContentState
        : sectionState?.contentState ?? "draft"
      : undefined;

  let topicSectionSnapshot = null;
  if (topicCode && sectionCode) {
    const existingSectionUploads = await listScriptUploads({
      subjectCode,
      limit: 600,
    });
    const prospectiveUploads: ScriptUploadState[] = validFiles.map((file) => ({
      id: `pending-${file.name}`,
      uploadKind,
      studentCode,
      subjectCode,
      assessmentCode,
      note,
      originalFileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      relativePath: "",
      uploadedAt: Date.now(),
      uploadedBy: "teacher",
      topicCode,
      sectionCode,
      artifactType:
        inferTopicArtifactTypeFromFileName(file.name) === "unknown"
          ? inferTopicArtifactTypeFromAssessmentCode(assessmentCode)
          : inferTopicArtifactTypeFromFileName(file.name),
      contentState,
    }));
    const generatedProspectiveUploads: ScriptUploadState[] = autoGenerateCorrections
      ? [
          {
            id: "pending-generated-guide",
            uploadKind: "semester_review",
            studentCode,
            subjectCode,
            assessmentCode,
            note,
            originalFileName: `${assessmentCode}-semester_review-auto-guide.md`,
            mimeType: "text/markdown",
            sizeBytes: 0,
            relativePath: "",
            uploadedAt: Date.now(),
            uploadedBy: "system",
            topicCode,
            sectionCode,
            artifactType: "guide",
            contentState,
          },
        ]
      : [];
    const snapshot = buildTopicSectionSnapshot({
      topicCode,
      sectionCode,
      contentState: contentState ?? "draft",
      uploads: [
        ...existingSectionUploads,
        ...prospectiveUploads,
        ...generatedProspectiveUploads,
      ],
      updatedAt: Date.now(),
      updatedBy: "teacher",
    });

    if (contentState === "released" && snapshot.missingArtifacts.length > 0) {
      return NextResponse.json(
        {
          error: "topic_section_release_blocked_missing_artifacts",
          topicCode,
          sectionCode,
          requiredArtifacts: TOPIC4_REQUIRED_ARTIFACTS,
          missingArtifacts: snapshot.missingArtifacts,
        },
        { status: 400 }
      );
    }
    topicSectionSnapshot = snapshot;
  }

  for (const file of validFiles) {
    const extension = getExtension(file.name || "");
    const id = randomBytes(12).toString("hex");
    const safeName = sanitizeSegment(path.basename(file.name, extension), "upload");
    const persistedName = `${Date.now()}-${safeName}-${id}${extension}`;
    const absolutePath = path.join(studentDir, persistedName);
    const relativePath = path
      .relative(baseDir, absolutePath)
      .replaceAll("\\", "/");
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(absolutePath, bytes);

    const fileArtifactType = inferTopicArtifactTypeFromFileName(file.name);
    const artifactType =
      fileArtifactType === "unknown"
        ? inferTopicArtifactTypeFromAssessmentCode(assessmentCode)
        : fileArtifactType;
    const saved = await saveScriptUpload({
      id,
      uploadKind,
      studentCode,
      subjectCode,
      assessmentCode,
      note,
      originalFileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      relativePath,
      uploadedAt: Date.now(),
      uploadedBy: "teacher",
      topicCode,
      sectionCode,
      artifactType,
      contentState,
    });
    savedUploads.push(saved.upload);
    sourceFileNames.push(file.name);
  }

  const generatedUploads: ScriptUploadState[] = [];
  if (autoGenerateCorrections) {
    const generated = buildGeneratedCorrectionGuide({
      subjectCode,
      assessmentCode,
      sourceFiles: sourceFileNames,
      lecturerNote: note,
    });
    const generatedKinds: Array<ScriptUploadState["uploadKind"]> = [
      "semester_review",
      "question_bank_archive",
    ];

    for (const generatedKind of generatedKinds) {
      const id = randomBytes(12).toString("hex");
      const baseName = `${assessmentCode}-${generatedKind}-auto-guide.md`;
      const safeName = sanitizeSegment(path.basename(baseName, ".md"), "auto-guide");
      const persistedName = `${Date.now()}-${safeName}-${id}.md`;
      const absolutePath = path.join(studentDir, persistedName);
      const relativePath = path.relative(baseDir, absolutePath).replaceAll("\\", "/");
      const bytes = Buffer.from(generated, "utf8");
      await writeFile(absolutePath, bytes);

      const savedGenerated = await saveScriptUpload({
        id,
        uploadKind: generatedKind,
        studentCode,
        subjectCode,
        assessmentCode,
        note: `Auto-generated from assessment pack ingest (${sourceFileNames.length} source file(s)).`,
        originalFileName: baseName,
        mimeType: "text/markdown",
        sizeBytes: bytes.length,
        relativePath,
        uploadedAt: Date.now(),
        uploadedBy: "system",
        topicCode,
        sectionCode,
        artifactType: "guide",
        contentState,
      });
      generatedUploads.push(savedGenerated.upload);
    }
  }

  if (topicCode && sectionCode) {
    const allSectionUploads = await listScriptUploads({
      subjectCode,
      limit: 600,
    });
    const snapshot = buildTopicSectionSnapshot({
      topicCode,
      sectionCode,
      contentState: contentState ?? "draft",
      uploads: allSectionUploads,
      updatedAt: Date.now(),
      updatedBy: "teacher",
    });

    await setTopicSectionState({
      subjectCode,
      topicCode,
      sectionCode,
      contentState:
        snapshot.missingArtifacts.length === 0 && (contentState ?? "draft") === "draft"
          ? "ready_for_review"
          : contentState ?? "draft",
      updatedBy: "teacher",
    });
    topicSectionSnapshot = snapshot;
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
      autoGenerateCorrections,
      generatedCount: generatedUploads.length,
    },
  });

  return NextResponse.json({
    uploads: [...savedUploads, ...generatedUploads],
    generatedUploads,
    topicSectionSnapshot,
  });
}
