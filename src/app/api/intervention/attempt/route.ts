import { NextRequest, NextResponse } from "next/server";
import { getAttempt, getStorageMode, saveAttempt } from "@/lib/interventionStore";
import {
  AttemptState,
  normalizeStudentCode,
} from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { getStudentAccessSession, getTeacherAccess } from "@/lib/routeAuth";

export async function GET(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);
  const requestedStudentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const assessmentId = request.nextUrl.searchParams.get("assessmentId") ?? "";

  if (!assessmentId) {
    return NextResponse.json(
      { error: "assessmentId is required" },
      { status: 400 }
    );
  }

  if (!teacherAccess && !studentSession) {
    return NextResponse.json({ error: "student_access_required" }, { status: 401 });
  }

  if (teacherAccess && !requestedStudentCode) {
    return NextResponse.json(
      { error: "studentCode is required for teacher access" },
      { status: 400 }
    );
  }

  if (!teacherAccess && requestedStudentCode && requestedStudentCode !== studentSession!.studentCode) {
    return NextResponse.json({ error: "forbidden_student_scope" }, { status: 403 });
  }

  const studentCode = teacherAccess
    ? requestedStudentCode
    : studentSession!.studentCode;

  const attempt = await getAttempt(studentCode, assessmentId);
  const storageMode = await getStorageMode();
  return NextResponse.json({ attempt, storageMode });
}

export async function POST(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);

  if (!teacherAccess && !studentSession) {
    return NextResponse.json({ error: "student_access_required" }, { status: 401 });
  }

  const payload = (await request.json()) as AttemptState;

  if (!payload.assessmentId) {
    return NextResponse.json(
      { error: "assessmentId is required" },
      { status: 400 }
    );
  }

  if (teacherAccess && !payload.studentCode) {
    return NextResponse.json(
      { error: "studentCode is required for teacher access" },
      { status: 400 }
    );
  }

  const resolvedSubject = resolveSubjectCode(payload.subjectCode, payload.assessmentId);
  const scopedStudentCode = teacherAccess
    ? normalizeStudentCode(payload.studentCode)
    : studentSession!.studentCode;

  if (!teacherAccess && resolvedSubject !== studentSession!.subjectCode) {
    return NextResponse.json({ error: "forbidden_subject_scope" }, { status: 403 });
  }

  const attempt: AttemptState = {
    ...payload,
    subjectCode: resolvedSubject,
    studentCode: scopedStudentCode,
    updatedAt: payload.updatedAt ?? Date.now(),
  };

  const saved = await saveAttempt(attempt);
  return NextResponse.json(saved);
}
