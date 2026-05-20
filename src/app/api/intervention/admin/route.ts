import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  deactivateLegacyDuplicateIdentities,
  detectDuplicateStudentIdentities,
  getStorageMode,
  listInterventionEvents,
  listAttempts,
  listReleases,
  listScriptUploads,
  listTopicSectionStates,
  listSupportAssignments,
  listStudentIdentities,
  listStudentProfiles,
  reactivateAllStudentIdentities,
  rotateStudentIdentityAccessCode,
  saveInterventionEvent,
  setStudentIdentityActiveState,
  setTopicSectionState,
} from "@/lib/interventionStore";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { getSubjectCatalog } from "@/lib/interventionCatalog";
import { buildContentAuditReport } from "@/lib/contentAudit";
import { buildTopicSectionSnapshot } from "@/lib/topicContentLifecycle";
import {
  hasTeacherAccessFromCookie,
  TEACHER_ACCESS_COOKIE,
} from "@/lib/teacherAccess";

export async function GET() {
  const cookieStore = await cookies();
  const teacherAccess = await hasTeacherAccessFromCookie(
    cookieStore.get(TEACHER_ACCESS_COOKIE)?.value
  );

  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const [attempts, releases, profiles, identities, supportAssignments, events, uploads, topicSectionStates] =
    await Promise.all([
      listAttempts(),
      listReleases(),
      listStudentProfiles(),
      listStudentIdentities(),
      listSupportAssignments(),
      listInterventionEvents({ limit: 200 }),
      listScriptUploads({ limit: 200 }),
      listTopicSectionStates(),
    ]);
  const duplicateAudit = await detectDuplicateStudentIdentities();
  const storageMode = await getStorageMode();
  const contentAudit = buildContentAuditReport();
  return NextResponse.json({
    attempts,
    releases,
    profiles,
    identities,
    supportAssignments,
    events,
    uploads,
    duplicateAudit,
    contentAudit,
    topicSectionStates,
    subjects: getSubjectCatalog(),
    storageMode,
  });
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const teacherAccess = await hasTeacherAccessFromCookie(
    cookieStore.get(TEACHER_ACCESS_COOKIE)?.value
  );

  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const payload = (await request.json().catch(() => ({}))) as {
    action?: string;
    entries?: Array<{ subjectCode: string; studentCode: string }>;
    isActive?: boolean;
    subjectCode?: string;
    topicCode?: string;
    sectionCode?: string;
    contentState?: "draft" | "ready_for_review" | "released";
    studentCode?: string;
    nextAllocatedNumber?: string;
    overrideReason?: string;
  };
  if (payload.action === "cleanup_legacy_duplicates") {
    const result = await deactivateLegacyDuplicateIdentities();
    return NextResponse.json({ ok: true, result });
  }

  if (payload.action === "set_identity_active_state") {
    const entries = (payload.entries ?? [])
      .filter((entry) => entry.studentCode && entry.subjectCode)
      .map((entry) => ({
        subjectCode: resolveSubjectCode(entry.subjectCode, null),
        studentCode: entry.studentCode,
      }));
    if (!entries.length) {
      return NextResponse.json({ error: "no_entries_supplied" }, { status: 400 });
    }
    await setStudentIdentityActiveState(entries, Boolean(payload.isActive));
    return NextResponse.json({ ok: true, updatedCount: entries.length });
  }

  if (payload.action === "reactivate_all_identities") {
    await reactivateAllStudentIdentities();
    return NextResponse.json({ ok: true });
  }

  if (payload.action === "rotate_identity_access_code") {
    const nextAllocatedNumber = payload.nextAllocatedNumber?.trim().toUpperCase() ?? "";
    if (!payload.subjectCode || !payload.studentCode || !nextAllocatedNumber) {
      return NextResponse.json(
        { error: "subjectCode, studentCode, and nextAllocatedNumber are required" },
        { status: 400 }
      );
    }
    try {
      const rotated = await rotateStudentIdentityAccessCode({
        subjectCode: resolveSubjectCode(payload.subjectCode, null),
        studentCode: payload.studentCode,
        nextAllocatedNumber,
        rotatedBy: "teacher",
      });
      return NextResponse.json({ ok: true, identity: rotated });
    } catch (error) {
      const code = error instanceof Error ? error.message : "identity_rotation_failed";
      const status =
        code === "student_identity_not_found"
          ? 404
          : code === "access_code_already_allocated"
            ? 409
            : 500;
      return NextResponse.json({ error: code }, { status });
    }
  }

  if (payload.action === "export_identity_audit") {
    const subjectCode = payload.subjectCode
      ? resolveSubjectCode(payload.subjectCode, null)
      : undefined;
    const identities = await listStudentIdentities(subjectCode);
    const events = await listInterventionEvents({
      subjectCode,
      limit: 500,
    });
    await saveInterventionEvent({
      eventName: "identity_audit_exported",
      actor: "teacher",
      studentCode: "SYSTEM",
      subjectCode: subjectCode ?? null,
      assessmentId: null,
      metadata: {
        subjectCode: subjectCode ?? "all",
        identityCount: identities.length,
      },
    });
    return NextResponse.json({ ok: true, identities, events });
  }

  if (payload.action === "set_topic_section_state") {
    if (!payload.topicCode || !payload.sectionCode || !payload.contentState) {
      return NextResponse.json(
        { error: "topicCode, sectionCode, and contentState are required" },
        { status: 400 }
      );
    }
    const subjectCode = resolveSubjectCode(payload.subjectCode ?? "n5", null);

    if (payload.contentState === "released") {
      const uploads = await listScriptUploads({ subjectCode, limit: 600 });
      const snapshot = buildTopicSectionSnapshot({
        topicCode: payload.topicCode,
        sectionCode: payload.sectionCode,
        contentState: payload.contentState,
        uploads,
        updatedAt: Date.now(),
        updatedBy: "teacher",
      });
      if (snapshot.missingArtifacts.length > 0) {
        return NextResponse.json(
          {
            error: "topic_section_release_blocked_missing_artifacts",
            topicCode: payload.topicCode,
            sectionCode: payload.sectionCode,
            requiredArtifacts: snapshot.requiredArtifacts,
            missingArtifacts: snapshot.missingArtifacts,
          },
          { status: 400 }
        );
      }
    }

    const saved = await setTopicSectionState({
      subjectCode,
      topicCode: payload.topicCode,
      sectionCode: payload.sectionCode,
      contentState: payload.contentState,
      updatedBy: "teacher",
    });
    await saveInterventionEvent({
      eventName: "topic_section_state_changed",
      actor: "teacher",
      studentCode: "SYSTEM",
      subjectCode: null,
      assessmentId: null,
      metadata: {
        topicCode: saved.topicCode,
        sectionCode: saved.sectionCode,
        subjectCode: saved.subjectCode,
        contentState: saved.contentState,
      },
    });
    return NextResponse.json({ ok: true, topicSectionState: saved });
  }

  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
