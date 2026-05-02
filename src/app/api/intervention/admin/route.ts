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
  listSupportAssignments,
  listStudentIdentities,
  listStudentProfiles,
  reactivateAllStudentIdentities,
  setStudentIdentityActiveState,
} from "@/lib/interventionStore";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { getSubjectCatalog } from "@/lib/interventionCatalog";
import { buildContentAuditReport } from "@/lib/contentAudit";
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

  const [attempts, releases, profiles, identities, supportAssignments, events, uploads] =
    await Promise.all([
      listAttempts(),
      listReleases(),
      listStudentProfiles(),
      listStudentIdentities(),
      listSupportAssignments(),
      listInterventionEvents({ limit: 200 }),
      listScriptUploads({ limit: 200 }),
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

  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
