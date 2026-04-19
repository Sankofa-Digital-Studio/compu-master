import { NextRequest, NextResponse } from "next/server";
import {
  getRelease,
  getStorageMode,
  listReleases,
  saveRelease,
} from "@/lib/interventionStore";
import { normalizeStudentCode } from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { getStudentAccessSession, getTeacherAccess } from "@/lib/routeAuth";

export async function GET(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);
  const studentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const subjectCode = resolveSubjectCode(
    request.nextUrl.searchParams.get("subjectCode"),
    request.nextUrl.searchParams.get("assessmentId")
  );

  if (studentCode || (!teacherAccess && studentSession)) {
    if (!teacherAccess) {
      if (!studentSession) {
        return NextResponse.json({ error: "student_access_required" }, { status: 401 });
      }

      if (studentCode && studentSession.studentCode !== studentCode) {
        return NextResponse.json({ error: "forbidden_student_scope" }, { status: 403 });
      }
    }

    const release = await getRelease(
      teacherAccess ? studentCode : studentSession!.studentCode,
      teacherAccess ? subjectCode : studentSession!.subjectCode
    );
    const storageMode = await getStorageMode();
    return NextResponse.json({ release, storageMode });
  }

  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const releases = await listReleases();
  const storageMode = await getStorageMode();
  return NextResponse.json({ releases, storageMode });
}

export async function POST(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);

  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const payload = (await request.json()) as {
    subjectCode?: string;
    studentCode: string;
    releasedAssessmentId: string;
    updatedAt?: number;
  };

  if (!payload.studentCode || !payload.releasedAssessmentId) {
    return NextResponse.json(
      { error: "studentCode and releasedAssessmentId are required" },
      { status: 400 }
    );
  }

  const saved = await saveRelease({
    subjectCode: resolveSubjectCode(payload.subjectCode, payload.releasedAssessmentId),
    studentCode: normalizeStudentCode(payload.studentCode),
    releasedAssessmentId: payload.releasedAssessmentId,
    updatedAt: payload.updatedAt ?? Date.now(),
  });

  return NextResponse.json(saved);
}
