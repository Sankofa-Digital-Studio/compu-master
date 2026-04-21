import { NextRequest, NextResponse } from "next/server";
import {
  deleteSupportAssignment,
  getSupportAssignment,
  listSupportAssignments,
  saveSupportAssignment,
} from "@/lib/interventionStore";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { normalizeStudentCode } from "@/lib/interventionAttempt";
import { getStudentAccessSession, getTeacherAccess } from "@/lib/routeAuth";
import { getFeatureFlags } from "@/lib/featureFlags";

export async function GET(request: NextRequest) {
  const flags = getFeatureFlags();
  if (!flags.supportAssignmentsEnabled) {
    return NextResponse.json({ assignments: [], disabled: true });
  }

  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);
  const studentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const assessmentId = request.nextUrl.searchParams.get("assessmentId") ?? "";
  const subjectCodeParam = request.nextUrl.searchParams.get("subjectCode");
  const subjectCode = subjectCodeParam
    ? resolveSubjectCode(subjectCodeParam, assessmentId || null)
    : null;

  if (!teacherAccess && !studentSession) {
    return NextResponse.json({ error: "student_access_required" }, { status: 401 });
  }

  if (teacherAccess) {
    const assignments = await listSupportAssignments({
      studentCode: studentCode || undefined,
      subjectCode: subjectCode ?? undefined,
      assessmentId: assessmentId || undefined,
    });

    return NextResponse.json({ assignments });
  }

  if (studentCode && studentCode !== studentSession!.studentCode) {
    return NextResponse.json({ error: "forbidden_student_scope" }, { status: 403 });
  }

  if (subjectCode && subjectCode !== studentSession!.subjectCode) {
    return NextResponse.json({ error: "forbidden_subject_scope" }, { status: 403 });
  }

  const assignments = await listSupportAssignments({
    studentCode: studentSession!.studentCode,
    subjectCode: studentSession!.subjectCode,
    assessmentId: assessmentId || undefined,
  });

  return NextResponse.json({ assignments });
}

export async function POST(request: NextRequest) {
  const flags = getFeatureFlags();
  if (!flags.supportAssignmentsEnabled) {
    return NextResponse.json({ error: "feature_disabled" }, { status: 503 });
  }

  const teacherAccess = await getTeacherAccess(request);

  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const payload = (await request.json()) as {
    studentCode: string;
    subjectCode?: string;
    assessmentId: string;
    assetIds: string[];
    note?: string;
  };

  if (!payload.studentCode || !payload.assessmentId) {
    return NextResponse.json(
      { error: "studentCode and assessmentId are required" },
      { status: 400 }
    );
  }

  const subjectCode = resolveSubjectCode(payload.subjectCode, payload.assessmentId);
  const normalizedStudentCode = normalizeStudentCode(payload.studentCode);
  const assetIds = Array.isArray(payload.assetIds)
    ? payload.assetIds.map((assetId) => assetId.trim()).filter(Boolean)
    : [];

  if (!assetIds.length) {
    const deleted = await deleteSupportAssignment(
      normalizedStudentCode,
      subjectCode,
      payload.assessmentId
    );
    return NextResponse.json({ deleted: true, storageMode: deleted.storageMode });
  }

  const existing = await getSupportAssignment(
    normalizedStudentCode,
    subjectCode,
    payload.assessmentId
  );

  const saved = await saveSupportAssignment({
    studentCode: normalizedStudentCode,
    subjectCode,
    assessmentId: payload.assessmentId,
    assetIds,
    note: payload.note ?? "",
    assignedAt: existing?.assignedAt ?? Date.now(),
    updatedAt: Date.now(),
  });

  return NextResponse.json(saved);
}

export async function DELETE(request: NextRequest) {
  const flags = getFeatureFlags();
  if (!flags.supportAssignmentsEnabled) {
    return NextResponse.json({ error: "feature_disabled" }, { status: 503 });
  }

  const teacherAccess = await getTeacherAccess(request);

  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const payload = (await request.json()) as {
    studentCode: string;
    subjectCode?: string;
    assessmentId: string;
  };

  if (!payload.studentCode || !payload.assessmentId) {
    return NextResponse.json(
      { error: "studentCode and assessmentId are required" },
      { status: 400 }
    );
  }

  const subjectCode = resolveSubjectCode(payload.subjectCode, payload.assessmentId);
  const deleted = await deleteSupportAssignment(
    normalizeStudentCode(payload.studentCode),
    subjectCode,
    payload.assessmentId
  );

  return NextResponse.json({ deleted: true, storageMode: deleted.storageMode });
}
