import { NextRequest } from "next/server";
import {
  getSupportAssignment,
  getAttempt,
  getStorageMode,
  saveSupportAssignment,
  saveAttempt,
  saveInterventionEvent,
} from "@/lib/interventionStore";
import {
  AttemptState,
  normalizeStudentCode,
} from "@/lib/interventionAttempt";
import { getSubjectDefinition, resolveSubjectCode } from "@/lib/interventionCatalog";
import { getStudentAccessSession, getTeacherAccess } from "@/lib/routeAuth";
import { checkRateLimit } from "@/lib/rateLimit";
import { getApiMeta, isSameOriginWrite, jsonError, jsonOk } from "@/lib/apiRuntime";
import { withIdempotency } from "@/lib/idempotency";
import { logRequest } from "@/lib/requestLog";
import { buildLowScoreSupportTemplate } from "@/lib/supportIntervention";
import { buildN5GateLecturerProtocol } from "@/lib/n5GateLecturerProtocol";

function getAttemptMaxSeconds() {
  const raw = Number(process.env.STUDENT_ATTEMPT_MAX_SECONDS ?? "5400");
  if (!Number.isFinite(raw)) {
    return 5400;
  }
  return Math.max(120, Math.floor(raw));
}

function isResultDraftMode() {
  return (process.env.RESULTS_PUBLISH_MODE ?? "live").trim().toLowerCase() === "draft";
}

function getIntegrityMinSeconds() {
  const raw = Number(process.env.STUDENT_ATTEMPT_MIN_SECONDS ?? "45");
  if (!Number.isFinite(raw)) {
    return 45;
  }
  return Math.max(10, Math.floor(raw));
}

function getIntegrityMinCoveragePercent() {
  const raw = Number(process.env.STUDENT_ATTEMPT_MIN_COVERAGE_PERCENT ?? "35");
  if (!Number.isFinite(raw)) {
    return 35;
  }
  return Math.max(5, Math.min(100, Math.floor(raw)));
}

function getAssessmentQuestionCount(subjectCode: ReturnType<typeof resolveSubjectCode>, assessmentId: string) {
  const assessment = getSubjectDefinition(subjectCode).assessments.find(
    (candidate) => candidate.id === assessmentId
  );
  return assessment?.questions?.length ?? null;
}

export async function GET(request: NextRequest) {
  const meta = getApiMeta(request);
  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);
  const requestedStudentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const assessmentId = request.nextUrl.searchParams.get("assessmentId") ?? "";

  if (!assessmentId) {
    return jsonError(request, meta, 400, "assessmentId is required");
  }

  if (!teacherAccess && !studentSession) {
    return jsonError(request, meta, 401, "student_access_required");
  }

  if (teacherAccess && !requestedStudentCode) {
    return jsonError(request, meta, 400, "studentCode is required for teacher access");
  }

  if (!teacherAccess && requestedStudentCode && requestedStudentCode !== studentSession!.studentCode) {
    return jsonError(request, meta, 403, "forbidden_student_scope");
  }

  const studentCode = teacherAccess
    ? requestedStudentCode
    : studentSession!.studentCode;

  const attempt = await getAttempt(studentCode, assessmentId);
  const storageMode = await getStorageMode();
  const scopedAttempt =
    !teacherAccess && attempt && attempt.submittedAt && isResultDraftMode()
      ? {
          ...attempt,
          score: undefined,
          total: undefined,
          leakCounts: {},
          result: undefined,
        }
      : attempt;
  return jsonOk({ attempt: scopedAttempt, storageMode }, request, meta);
}

export async function OPTIONS(request: NextRequest) {
  return jsonOk({ ok: true }, request, getApiMeta(request));
}

export async function POST(request: NextRequest) {
  const meta = getApiMeta(request);
  if (!isSameOriginWrite(request)) {
    return jsonError(request, meta, 403, "csrf_origin_rejected");
  }

  const rateLimit = checkRateLimit(request, "intervention:attempt:post", 80, 60_000);
  if (!rateLimit.allowed) {
    return jsonError(request, meta, 429, "rate_limited", {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  const teacherAccess = await getTeacherAccess(request);
  const studentSession = await getStudentAccessSession(request);

  if (!teacherAccess && !studentSession) {
    return jsonError(request, meta, 401, "student_access_required");
  }

  const payload = (await request.json()) as AttemptState;

  if (!payload.assessmentId) {
    return jsonError(request, meta, 400, "assessmentId is required");
  }

  if (teacherAccess && !payload.studentCode) {
    return jsonError(request, meta, 400, "studentCode is required for teacher access");
  }

  const resolvedSubject = resolveSubjectCode(payload.subjectCode, payload.assessmentId);
  const scopedStudentCode = teacherAccess
    ? normalizeStudentCode(payload.studentCode)
    : studentSession!.studentCode;

  if (!teacherAccess && resolvedSubject !== studentSession!.subjectCode) {
    return jsonError(request, meta, 403, "forbidden_subject_scope");
  }

  const attempt: AttemptState = {
    ...payload,
    subjectCode: resolvedSubject,
    studentCode: scopedStudentCode,
    updatedAt: payload.updatedAt ?? Date.now(),
  };

  const elapsedMs = Math.max(0, (attempt.submittedAt ?? Date.now()) - attempt.startedAt);
  const maxDurationMs = getAttemptMaxSeconds() * 1000;
  if (attempt.submittedAt && elapsedMs > maxDurationMs) {
    return jsonError(request, meta, 408, "expired_attempt_window", {
      maxSeconds: getAttemptMaxSeconds(),
      elapsedSeconds: Math.floor(elapsedMs / 1000),
    });
  }

  const answeredCount = Object.keys(attempt.answers ?? {}).length;
  const expectedQuestionCount = getAssessmentQuestionCount(
    resolvedSubject,
    payload.assessmentId
  );
  const totalQuestions = Math.max(0, expectedQuestionCount ?? attempt.total ?? 0);
  const coveragePercent =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const suspiciouslyFast = elapsedSeconds < getIntegrityMinSeconds();
  const lowAnswerCoverage =
    totalQuestions >= 5 && coveragePercent < getIntegrityMinCoveragePercent();
  const integrityBlocked = Boolean(attempt.submittedAt) && (suspiciouslyFast || lowAnswerCoverage);

  if (integrityBlocked) {
    await saveInterventionEvent({
      eventName: "attempt_submit_blocked_integrity",
      actor: teacherAccess ? "teacher" : "student",
      studentCode: scopedStudentCode,
      subjectCode: resolvedSubject,
      assessmentId: payload.assessmentId,
      metadata: {
        suspiciouslyFast,
        lowAnswerCoverage,
        elapsedSeconds,
        answeredCount,
        totalQuestions,
        coveragePercent,
        minSeconds: getIntegrityMinSeconds(),
        minCoveragePercent: getIntegrityMinCoveragePercent(),
      },
    });

    return jsonError(request, meta, 422, "attempt_integrity_blocked", {
      suspiciouslyFast,
      lowAnswerCoverage,
      elapsedSeconds,
      answeredCount,
      totalQuestions,
      coveragePercent,
      minSeconds: getIntegrityMinSeconds(),
      minCoveragePercent: getIntegrityMinCoveragePercent(),
    });
  }

  const idempotencyKey = request.headers.get("idempotency-key")?.trim();

  const saveOperation = async () => {
    const previousAttempt = await getAttempt(scopedStudentCode, payload.assessmentId);
    const saved = await saveAttempt(attempt);

    if (!previousAttempt && attempt.startedAt && !attempt.submittedAt) {
      await saveInterventionEvent({
        eventName: "gate_started",
        actor: teacherAccess ? "teacher" : "student",
        studentCode: scopedStudentCode,
        subjectCode: resolvedSubject,
        assessmentId: payload.assessmentId,
        metadata: {
          startedAt: attempt.startedAt,
        },
      });
    }

    if (attempt.submittedAt && !previousAttempt?.submittedAt) {
      const leakIdentifier = `LEAK-${scopedStudentCode}-${attempt.assessmentId}-${attempt.submittedAt}`;
      await saveInterventionEvent({
        eventName: "gate_submitted",
        actor: teacherAccess ? "teacher" : "student",
        studentCode: scopedStudentCode,
        subjectCode: resolvedSubject,
        assessmentId: payload.assessmentId,
        metadata: {
          score: attempt.score ?? 0,
          total: attempt.total ?? 0,
          readinessPercent: attempt.result?.percent ?? 0,
          readinessBand: attempt.result?.readinessBand ?? "unknown",
          leakIdentifier,
          elapsedSeconds,
          suspiciouslyFast,
          lowAnswerCoverage,
        },
      });

      const readinessPercent = attempt.result?.percent ?? 0;
      const readinessBand = attempt.result?.readinessBand ?? "unknown";
      const topLeaks = Object.entries(attempt.leakCounts ?? {})
        .sort((left, right) => right[1] - left[1])
        .slice(0, 3)
        .map(([leak]) => leak);
      let supportAutoAssigned = false;
      const requiresAutoSupport = readinessBand === "critical" || readinessPercent <= 40;
      if (requiresAutoSupport) {
        const existingSupport = await getSupportAssignment(
          scopedStudentCode,
          resolvedSubject,
          payload.assessmentId
        );

        if (!existingSupport) {
          const template = buildLowScoreSupportTemplate(
            resolvedSubject,
            attempt.leakCounts
          );
          if (template.assetIds.length) {
            await saveSupportAssignment({
              studentCode: scopedStudentCode,
              subjectCode: resolvedSubject,
              assessmentId: payload.assessmentId,
              assetIds: template.assetIds,
              note: template.note,
              assignedAt: Date.now(),
              updatedAt: Date.now(),
            });
            supportAutoAssigned = true;
            await saveInterventionEvent({
              eventName: "support_auto_assigned",
              actor: "system",
              studentCode: scopedStudentCode,
              subjectCode: resolvedSubject,
              assessmentId: payload.assessmentId,
              metadata: {
                reason: "low_score_intervention",
                readinessPercent,
                readinessBand,
                assetCount: template.assetIds.length,
                topLeaks: template.topLeaks.join(", "),
              },
            });
          }
        }
      }

      const lecturerProtocol = buildN5GateLecturerProtocol({
        subjectCode: resolvedSubject,
        studentCode: scopedStudentCode,
        assessmentId: payload.assessmentId,
        readinessPercent,
        readinessBand,
        leakIdentifier,
        topLeaks,
        suspiciouslyFast,
        lowAnswerCoverage,
        supportAutoAssigned,
      });
      if (lecturerProtocol) {
        await saveInterventionEvent({
          eventName: lecturerProtocol.eventName,
          actor: "system",
          studentCode: scopedStudentCode,
          subjectCode: resolvedSubject,
          assessmentId: payload.assessmentId,
          metadata: lecturerProtocol.metadata,
        });
      }
      if (suspiciouslyFast || lowAnswerCoverage) {
        await saveInterventionEvent({
          eventName: "attempt_anomaly_flagged",
          actor: "system",
          studentCode: scopedStudentCode,
          subjectCode: resolvedSubject,
          assessmentId: payload.assessmentId,
          metadata: {
            leakIdentifier,
            suspiciouslyFast,
            lowAnswerCoverage,
          },
        });
      }
    } else if (attempt.submittedAt && previousAttempt?.submittedAt) {
      await saveInterventionEvent({
        eventName: "gate_submit_duplicate_blocked",
        actor: teacherAccess ? "teacher" : "student",
        studentCode: scopedStudentCode,
        subjectCode: resolvedSubject,
        assessmentId: payload.assessmentId,
        metadata: {
          requestId: meta.requestId,
        },
      });
    }

    return { saved, previousAttempt };
  };

  const result = idempotencyKey
    ? await withIdempotency(
        `attempt:${scopedStudentCode}:${attempt.assessmentId}`,
        idempotencyKey,
        saveOperation
      )
    : { value: await saveOperation(), replayed: false };

  if (result.replayed) {
    logRequest("info", {
      requestId: meta.requestId,
      route: "/api/intervention/attempt",
      event: "idempotent_replay",
      studentCode: scopedStudentCode,
      assessmentId: attempt.assessmentId,
    });
  }

  return jsonOk(result.value.saved, request, meta);
}
