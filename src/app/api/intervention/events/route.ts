import { NextRequest, NextResponse } from "next/server";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { normalizeStudentCode } from "@/lib/interventionAttempt";
import { getStudentAccessSession, getTeacherAccess } from "@/lib/routeAuth";
import {
  listInterventionEvents,
  saveInterventionEvent,
} from "@/lib/interventionStore";

export async function GET(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);

  if (!teacherAccess && !studentSession) {
    return NextResponse.json({ error: "student_access_required" }, { status: 401 });
  }

  const requestedStudentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const requestedAssessmentId =
    request.nextUrl.searchParams.get("assessmentId")?.trim() ?? "";
  const requestedSubjectCode = request.nextUrl.searchParams.get("subjectCode");
  const requestedLimit = Number(request.nextUrl.searchParams.get("limit") ?? "");

  if (!teacherAccess && requestedStudentCode && requestedStudentCode !== studentSession!.studentCode) {
    return NextResponse.json({ error: "forbidden_student_scope" }, { status: 403 });
  }

  if (!teacherAccess && requestedSubjectCode) {
    const normalizedSubject = resolveSubjectCode(
      requestedSubjectCode,
      requestedAssessmentId || null
    );
    if (normalizedSubject !== studentSession!.subjectCode) {
      return NextResponse.json({ error: "forbidden_subject_scope" }, { status: 403 });
    }
  }

  const events = await listInterventionEvents({
    studentCode: teacherAccess
      ? requestedStudentCode || undefined
      : studentSession!.studentCode,
    subjectCode: teacherAccess
      ? requestedSubjectCode
        ? resolveSubjectCode(requestedSubjectCode, requestedAssessmentId || null)
        : undefined
      : studentSession!.subjectCode,
    assessmentId: requestedAssessmentId || undefined,
    limit: Number.isFinite(requestedLimit) ? requestedLimit : undefined,
  });

  return NextResponse.json({ events });
}

export async function POST(request: NextRequest) {
  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);

  if (!teacherAccess && !studentSession) {
    return NextResponse.json({ error: "student_access_required" }, { status: 401 });
  }

  const payload = (await request.json()) as {
    eventName?: string;
    studentCode?: string;
    subjectCode?: string;
    assessmentId?: string;
    metadata?: Record<string, unknown>;
  };

  const eventName = payload.eventName?.trim() ?? "";
  if (!eventName) {
    return NextResponse.json({ error: "eventName is required" }, { status: 400 });
  }

  const assessmentId = payload.assessmentId?.trim() || null;
  const subjectCode =
    payload.subjectCode && payload.subjectCode.trim()
      ? resolveSubjectCode(payload.subjectCode, assessmentId)
      : null;

  if (teacherAccess) {
    const studentCode = normalizeStudentCode(payload.studentCode ?? "");
    if (!studentCode) {
      return NextResponse.json(
        { error: "studentCode is required for teacher event logging" },
        { status: 400 }
      );
    }

    const saved = await saveInterventionEvent({
      eventName,
      actor: "teacher",
      studentCode,
      subjectCode,
      assessmentId,
      metadata: payload.metadata,
    });

    return NextResponse.json({ event: saved });
  }

  const saved = await saveInterventionEvent({
    eventName,
    actor: "student",
    studentCode: studentSession!.studentCode,
    subjectCode: subjectCode ?? studentSession!.subjectCode,
    assessmentId,
    metadata: payload.metadata,
  });

  return NextResponse.json({ event: saved });
}

