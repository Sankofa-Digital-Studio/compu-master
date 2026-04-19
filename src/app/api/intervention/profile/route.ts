import { NextRequest, NextResponse } from "next/server";
import {
  getStorageMode,
  getStudentProfile,
  saveStudentProfile,
} from "@/lib/interventionStore";
import { normalizeStudentCode } from "@/lib/interventionAttempt";
import {
  supportsAcademicProfile,
  type StudentAcademicProfile,
} from "@/lib/studentPerformance";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { getStudentAccessSession, getTeacherAccess } from "@/lib/routeAuth";

export async function GET(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);
  const requestedStudentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const requestedSubjectCode = resolveSubjectCode(
    request.nextUrl.searchParams.get("subjectCode"),
    null
  );

  if (!teacherAccess && !studentSession) {
    return NextResponse.json({ error: "student_access_required" }, { status: 401 });
  }

  if (teacherAccess && !requestedStudentCode) {
    return NextResponse.json(
      { error: "studentCode is required" },
      { status: 400 }
    );
  }

  if (
    !teacherAccess &&
    requestedStudentCode &&
    requestedStudentCode !== studentSession!.studentCode
  ) {
    return NextResponse.json({ error: "forbidden_student_scope" }, { status: 403 });
  }

  const studentCode = teacherAccess
    ? requestedStudentCode
    : studentSession!.studentCode;
  const subjectCode = teacherAccess
    ? requestedSubjectCode
    : studentSession!.subjectCode;

  if (!supportsAcademicProfile(subjectCode)) {
    return NextResponse.json({ profile: null, storageMode: await getStorageMode() });
  }

  const profile = await getStudentProfile(studentCode, subjectCode);
  const storageMode = await getStorageMode();
  return NextResponse.json({ profile, storageMode });
}

export async function POST(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);

  if (!teacherAccess && !studentSession) {
    return NextResponse.json({ error: "student_access_required" }, { status: 401 });
  }

  const payload = (await request.json()) as StudentAcademicProfile;
  const subjectCode = resolveSubjectCode(payload.subjectCode, null);

  if (!supportsAcademicProfile(subjectCode)) {
    return NextResponse.json(
      { error: "studentCode and an N5 or N6 subjectCode are required" },
      { status: 400 }
    );
  }

  if (teacherAccess && !payload.studentCode) {
    return NextResponse.json(
      { error: "studentCode is required for teacher access" },
      { status: 400 }
    );
  }

  if (!teacherAccess && subjectCode !== studentSession!.subjectCode) {
    return NextResponse.json({ error: "forbidden_subject_scope" }, { status: 403 });
  }

  const scopedStudentCode = teacherAccess
    ? normalizeStudentCode(payload.studentCode)
    : studentSession!.studentCode;

  const saved = await saveStudentProfile({
    ...payload,
    subjectCode,
    studentCode: scopedStudentCode,
    updatedAt: payload.updatedAt ?? Date.now(),
  });

  return NextResponse.json(saved);
}
