import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getStorageMode,
  listAttempts,
  listReleases,
  listSupportAssignments,
  listStudentIdentities,
  listStudentProfiles,
} from "@/lib/interventionStore";
import { getSubjectCatalog } from "@/lib/interventionCatalog";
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

  const [attempts, releases, profiles, identities, supportAssignments] = await Promise.all([
    listAttempts(),
    listReleases(),
    listStudentProfiles(),
    listStudentIdentities(),
    listSupportAssignments(),
  ]);
  const storageMode = await getStorageMode();
  return NextResponse.json({
    attempts,
    releases,
    profiles,
    identities,
    supportAssignments,
    subjects: getSubjectCatalog(),
    storageMode,
  });
}
