import { NextRequest } from "next/server";
import { listScriptUploads } from "@/lib/interventionStore";
import { getStudentAccessSession } from "@/lib/routeAuth";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { getApiMeta, jsonError, jsonOk } from "@/lib/apiRuntime";

export async function GET(request: NextRequest) {
  const meta = getApiMeta(request);
  const studentSession = await getStudentAccessSession(request);
  if (!studentSession) {
    return jsonError(request, meta, 401, "student_access_required");
  }

  const requestedSubjectCode = request.nextUrl.searchParams.get("subjectCode");
  const subjectCode = resolveSubjectCode(
    requestedSubjectCode ?? studentSession.subjectCode,
    null
  );
  if (subjectCode !== studentSession.subjectCode) {
    return jsonError(request, meta, 403, "subject_scope_mismatch");
  }

  const assessmentCode = request.nextUrl.searchParams.get("assessmentCode")?.trim();
  const uploads = await listScriptUploads({
    studentCode: studentSession.studentCode,
    subjectCode,
    assessmentCode: assessmentCode || undefined,
    limit: 300,
  });

  return jsonOk({ uploads }, request, meta);
}
