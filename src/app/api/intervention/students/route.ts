import { NextRequest } from "next/server";
import {
  bulkClaimStudentIdentities,
  claimStudentIdentity,
  getStudentPassphraseStatus,
  setStudentPassphrase,
  createStudentSession,
  getStorageMode,
  listActiveStudentIdentities,
  listStudentIdentities,
  saveInterventionEvent,
} from "@/lib/interventionStore";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import type { StudentIdentity } from "@/lib/studentIdentity";
import {
  STUDENT_ACCESS_COOKIE,
  TEACHER_ACCESS_COOKIE,
  hasTeacherAccessFromCookie,
} from "@/lib/teacherAccess";
import { checkRateLimit } from "@/lib/rateLimit";
import { getApiMeta, isSameOriginWrite, jsonError, jsonOk } from "@/lib/apiRuntime";
import { isPilotAllowed } from "@/lib/pilotCohort";

function redactStudentAccessCode(identity: StudentIdentity): StudentIdentity {
  return {
    ...identity,
    allocatedNumber: "",
    activeDeviceId: undefined,
    lastVerifiedAt: undefined,
  };
}

function withPassphraseStatus(identity: StudentIdentity): StudentIdentity {
  return {
    ...identity,
    passphraseConfigured: getStudentPassphraseStatus(
      identity.subjectCode,
      identity.studentCode
    ).configured,
  };
}
export async function GET(request: NextRequest) {
  const meta = getApiMeta(request);
  const subjectCodeParam = request.nextUrl.searchParams.get("subjectCode");
  const includeInactiveParam = request.nextUrl.searchParams.get("includeInactive");
  const teacherAccess = await hasTeacherAccessFromCookie(
    request.cookies.get(TEACHER_ACCESS_COOKIE)?.value
  );

  if (!teacherAccess && !subjectCodeParam) {
    return jsonError(request, meta, 400, "subjectCode is required for student access list");
  }

  const subjectCode = subjectCodeParam
    ? resolveSubjectCode(subjectCodeParam, null)
    : undefined;
  const includeInactive = includeInactiveParam === "true" && teacherAccess;
  const identities = includeInactive
    ? await listStudentIdentities(subjectCode)
    : await listActiveStudentIdentities(subjectCode);
  const storageMode = await getStorageMode();

  return jsonOk(
    {
      identities: (teacherAccess
        ? identities
        : identities.map(redactStudentAccessCode)).map(withPassphraseStatus),
      storageMode,
    },
    request,
    meta
  );
}

export async function OPTIONS(request: NextRequest) {
  return jsonOk({ ok: true }, request, getApiMeta(request));
}

export async function POST(request: NextRequest) {
  const meta = getApiMeta(request);
  if (!isSameOriginWrite(request)) {
    return jsonError(request, meta, 403, "csrf_origin_rejected");
  }

  const rateLimit = checkRateLimit(request, "intervention:students:post", 30, 60_000);
  if (!rateLimit.allowed) {
    return jsonError(request, meta, 429, "rate_limited", {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  const payload = (await request.json()) as {
    subjectCode: string;
    allocatedNumber: string;
    accessCode?: string;
    firstName?: string;
    lastName?: string;
    studentCode?: string;
    deviceId?: string;
    verificationLastName?: string;
    verificationAllocatedNumber?: string;
    lecturerOverride?: boolean;
    action?: "set_passphrase";
    passphrase?: string;
    overrideReason?: string;
    readinessBaseline?: Record<string, string | number | boolean>;
    students?: Array<{
      subjectCode: string;
      allocatedNumber: string;
      firstName: string;
      lastName: string;
    }>;
  };

  const teacherAccess = await hasTeacherAccessFromCookie(
    request.cookies.get(TEACHER_ACCESS_COOKIE)?.value
  );

  try {
    if (payload.action === "set_passphrase") {
      const subjectCode = resolveSubjectCode(payload.subjectCode, null);
      const identity = await setStudentPassphrase({
        subjectCode,
        studentCode: payload.studentCode ?? "",
        currentAccessCode: payload.accessCode ?? "",
        passphrase: payload.passphrase ?? "",
      });
      const response = jsonOk({ identity, passphraseChanged: true }, request, meta);
      const studentSession = await createStudentSession(identity, payload.deviceId);
      response.cookies.set(STUDENT_ACCESS_COOKIE, studentSession.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 14 });
      return response;
    }
    if (payload.students?.length) {
      if (!teacherAccess) {
        return jsonError(request, meta, 401, "teacher_access_required");
      }

      const identities = await bulkClaimStudentIdentities(
        payload.students.map((student) => ({
          subjectCode: resolveSubjectCode(student.subjectCode, null),
          allocatedNumber: student.allocatedNumber,
          firstName: student.firstName,
          lastName: student.lastName,
        }))
      );
      const storageMode = await getStorageMode();
      return jsonOk({ identities, storageMode }, request, meta);
    }

    if ((payload.firstName || payload.lastName) && !teacherAccess) {
      return jsonError(request, meta, 401, "teacher_access_required");
    }
    if (payload.lecturerOverride && !teacherAccess) {
      return jsonError(request, meta, 401, "teacher_access_required");
    }
    if (payload.lecturerOverride && !payload.overrideReason?.trim()) {
      return jsonError(request, meta, 400, "override_reason_required");
    }

    const claimed = await claimStudentIdentity({
      subjectCode: resolveSubjectCode(payload.subjectCode, null),
      allocatedNumber: payload.allocatedNumber,
      accessCode: payload.accessCode || (teacherAccess ? payload.allocatedNumber : ""),
      firstName: payload.firstName,
      lastName: payload.lastName,
      studentCode: payload.studentCode,
      deviceId: payload.deviceId,
      verificationLastName: payload.verificationLastName,
      verificationAllocatedNumber: payload.verificationAllocatedNumber,
      allowDeviceOverride: Boolean(payload.lecturerOverride && teacherAccess),
    });

    if (
      !teacherAccess &&
      !isPilotAllowed({
        studentCode: claimed.identity.studentCode,
        allocatedNumber: claimed.identity.allocatedNumber,
      })
    ) {
      return jsonError(request, meta, 403, "pilot_cohort_restricted");
    }

    if (claimed.requiresPassphraseChange) {
      return jsonOk({ ...claimed, passphraseRequired: true }, request, meta);
    }

    const response = jsonOk(claimed, request, meta);
    const studentSession = await createStudentSession(
      {
        studentCode: claimed.identity.studentCode,
        subjectCode: claimed.identity.subjectCode,
        allocatedNumber: claimed.identity.allocatedNumber,
      },
      payload.deviceId
    );

    await saveInterventionEvent({
      eventName: "student_profile_locked",
      actor: "student",
      studentCode: claimed.identity.studentCode,
      subjectCode: claimed.identity.subjectCode,
      metadata: {
        allocatedNumber: claimed.identity.allocatedNumber,
        deviceId: payload.deviceId ?? "",
      },
    });

    if (payload.readinessBaseline && typeof payload.readinessBaseline === "object") {
      await saveInterventionEvent({
        eventName: "readiness_map_baseline_recorded",
        actor: "student",
        studentCode: claimed.identity.studentCode,
        subjectCode: claimed.identity.subjectCode,
        metadata: {
          ...payload.readinessBaseline,
          recordedAt: Date.now(),
        },
      });
    }

    if (payload.lecturerOverride && teacherAccess) {
      await saveInterventionEvent({
        eventName: "lecturer_override_requested",
        actor: "teacher",
        studentCode: claimed.identity.studentCode,
        subjectCode: claimed.identity.subjectCode,
        metadata: {
          allocatedNumber: claimed.identity.allocatedNumber,
          deviceId: payload.deviceId ?? "",
          overrideReason: payload.overrideReason?.trim() ?? "",
        },
      });
      await saveInterventionEvent({
        eventName: "lecturer_override_completed",
        actor: "teacher",
        studentCode: claimed.identity.studentCode,
        subjectCode: claimed.identity.subjectCode,
        metadata: {
          allocatedNumber: claimed.identity.allocatedNumber,
          deviceId: payload.deviceId ?? "",
          overrideReason: payload.overrideReason?.trim() ?? "",
        },
      });
    }

    response.cookies.set(STUDENT_ACCESS_COOKIE, studentSession.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });

    return response;
  } catch (error) {
    const code = error instanceof Error ? error.message : "student_claim_failed";
    if (code.startsWith("device_profile_mismatch:")) {
      const remainingAttempts = Number(code.split(":")[1] ?? "1");
      return jsonError(request, meta, 403, "device_profile_mismatch", {
        remainingAttempts: Number.isFinite(remainingAttempts) ? remainingAttempts : 1,
      });
    }

    if (code === "device_access_revoked") {
      return jsonError(request, meta, 403, "device_access_revoked");
    }

    const status =
      code === "verification_required" || code === "registration_fields_required" || code === "passphrase_policy_failed" || code === "passphrase_change_limit_reached"
        ? 400
        : code === "access_code_required" || code === "invalid_access_code"
          ? 403
        : 500;

    return jsonError(request, meta, status, code);
  }
}
