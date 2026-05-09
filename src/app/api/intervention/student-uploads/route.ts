import { NextRequest } from "next/server";
import { listScriptUploads, listTopicSectionStates } from "@/lib/interventionStore";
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

  const sectionStates = await listTopicSectionStates();
  const stateMap = new Map(
    sectionStates.map((state) => [
      `${state.subjectCode}::${state.topicCode.toLowerCase()}::${state.sectionCode.toUpperCase()}`,
      state.contentState,
    ])
  );
  const filtered = uploads.filter((upload) => {
    const topicCode = upload.topicCode?.toLowerCase();
    if (topicCode !== "topic4" && topicCode !== "topic2") {
      return true;
    }
    if (!upload.sectionCode) {
      return false;
    }
    const key = `${upload.subjectCode}::${topicCode}::${upload.sectionCode.toUpperCase()}`;
    return stateMap.get(key) === "released";
  });

  return jsonOk({ uploads: filtered }, request, meta);
}
