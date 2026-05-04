import { NextRequest, NextResponse } from "next/server";
import {
  getRelease,
  getStorageMode,
  listInterventionEvents,
  listAttempts,
  listReleases,
  saveInterventionEvent,
  saveRelease,
} from "@/lib/interventionStore";
import { normalizeStudentCode } from "@/lib/interventionAttempt";
import { findAssessment, resolveSubjectCode } from "@/lib/interventionCatalog";
import { getStudentAccessSession, getTeacherAccess } from "@/lib/routeAuth";

function hasIntegrityReviewHold(
  events: Awaited<ReturnType<typeof listInterventionEvents>>,
  assessmentId: string
) {
  const scoped = events.filter((event) => event.assessmentId === assessmentId);
  const latestHold = scoped
    .filter(
      (event) =>
        event.eventName === "attempt_anomaly_flagged" ||
        event.eventName === "attempt_submit_blocked_integrity"
    )
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  if (!latestHold) {
    return false;
  }
  const latestClear = scoped
    .filter((event) => event.eventName === "integrity_review_cleared")
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  return !latestClear || latestClear.createdAt < latestHold.createdAt;
}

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
    forceRelease?: boolean;
  };

  if (!payload.studentCode || !payload.releasedAssessmentId) {
    return NextResponse.json(
      { error: "studentCode and releasedAssessmentId are required" },
      { status: 400 }
    );
  }

  const subjectCode = resolveSubjectCode(payload.subjectCode, payload.releasedAssessmentId);
  const studentCode = normalizeStudentCode(payload.studentCode);
  const assessment = findAssessment(subjectCode, payload.releasedAssessmentId);

  if (!assessment) {
    return NextResponse.json(
      { error: "invalid_assessment_for_subject" },
      { status: 400 }
    );
  }

  if (assessment.requiresCompletionOf?.length && !payload.forceRelease) {
    const attempts = await listAttempts();
    const completedAssessments = new Set(
      attempts
        .filter(
          (attempt) =>
            normalizeStudentCode(attempt.studentCode) === studentCode &&
            resolveSubjectCode(attempt.subjectCode, attempt.assessmentId) === subjectCode &&
            Boolean(attempt.submittedAt)
        )
        .map((attempt) => attempt.assessmentId)
    );
    const missingPrerequisites = assessment.requiresCompletionOf.filter(
      (assessmentId) => !completedAssessments.has(assessmentId)
    );

    if (missingPrerequisites.length > 0) {
      return NextResponse.json(
        { error: "prerequisite_gates_incomplete", missingPrerequisites },
        { status: 409 }
      );
    }
  }

  if (!payload.forceRelease) {
    const attempts = await listAttempts();
    const activeAttempt =
      attempts
        .filter(
          (attempt) =>
            normalizeStudentCode(attempt.studentCode) === studentCode &&
            resolveSubjectCode(attempt.subjectCode, attempt.assessmentId) === subjectCode &&
            Boolean(attempt.submittedAt)
        )
        .sort((a, b) => (b.submittedAt ?? 0) - (a.submittedAt ?? 0))[0] ?? null;

    const readinessPercent = activeAttempt?.result?.percent ?? null;
    const readinessBand = activeAttempt?.result?.readinessBand ?? null;
    const criticalAttempt = Boolean(
      activeAttempt &&
        (readinessBand === "critical" || (readinessPercent !== null && readinessPercent <= 40))
    );
    const integrityEvents = activeAttempt
      ? await listInterventionEvents({
          studentCode,
          subjectCode,
          assessmentId: activeAttempt.assessmentId,
          limit: 120,
        })
      : [];
    const integrityHold = Boolean(
      activeAttempt && hasIntegrityReviewHold(integrityEvents, activeAttempt.assessmentId)
    );

    if (integrityHold) {
      return NextResponse.json(
        {
          error: "attempt_integrity_review_required",
          detail:
            "Latest gate has integrity risk signals. Lecturer review clearance is required before release progression.",
          blockingAssessmentId: activeAttempt!.assessmentId,
        },
        { status: 409 }
      );
    }

    if (criticalAttempt) {
      const events = integrityEvents.length
        ? integrityEvents
        : await listInterventionEvents({
            studentCode,
            subjectCode,
            assessmentId: activeAttempt!.assessmentId,
            limit: 120,
          });
      const recoveryCompleted = events.some(
        (event) =>
          event.eventName === "recovery_completed" &&
          (event.metadata.criticalPathCompleted === true ||
            event.metadata.criticalPathCompleted === "true")
      );

      if (!recoveryCompleted) {
        return NextResponse.json(
          {
            error: "critical_recovery_incomplete",
            detail:
              "Low-score critical recovery protocol has not been completed for the latest submitted gate.",
            blockingAssessmentId: activeAttempt!.assessmentId,
          },
          { status: 409 }
        );
      }
    }
  }

  const previousRelease = await getRelease(studentCode, subjectCode);
  const saved = await saveRelease({
    subjectCode,
    studentCode,
    releasedAssessmentId: payload.releasedAssessmentId,
    updatedAt: payload.updatedAt ?? Date.now(),
  });
  await saveInterventionEvent({
    eventName: "release_updated",
    actor: "teacher",
    studentCode,
    subjectCode,
    assessmentId: payload.releasedAssessmentId,
    metadata: {
      previousReleaseId: previousRelease?.releasedAssessmentId ?? "none",
      forceRelease: Boolean(payload.forceRelease),
    },
  });

  return NextResponse.json(saved);
}
