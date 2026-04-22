import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getStorageMode,
  listInterventionEvents,
  listAttempts,
  listReleases,
  listScriptUploads,
  listSupportAssignments,
  listStudentIdentities,
  listStudentProfiles,
} from "@/lib/interventionStore";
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
    contentAudit,
    subjects: getSubjectCatalog(),
    storageMode,
  });
}
