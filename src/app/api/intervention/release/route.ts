import { NextRequest, NextResponse } from "next/server";
import {
  getRelease,
  getStorageMode,
  listReleases,
  saveRelease,
} from "@/lib/interventionStore";
import { normalizeStudentCode } from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";

export async function GET(request: NextRequest) {
  const studentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const subjectCode = resolveSubjectCode(
    request.nextUrl.searchParams.get("subjectCode"),
    request.nextUrl.searchParams.get("assessmentId")
  );

  if (studentCode) {
    const release = await getRelease(studentCode, subjectCode);
    const storageMode = await getStorageMode();
    return NextResponse.json({ release, storageMode });
  }

  const releases = await listReleases();
  const storageMode = await getStorageMode();
  return NextResponse.json({ releases, storageMode });
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as {
    subjectCode?: string;
    studentCode: string;
    releasedAssessmentId: string;
    updatedAt?: number;
  };

  if (!payload.studentCode || !payload.releasedAssessmentId) {
    return NextResponse.json(
      { error: "studentCode and releasedAssessmentId are required" },
      { status: 400 }
    );
  }

  const saved = await saveRelease({
    subjectCode: resolveSubjectCode(payload.subjectCode, payload.releasedAssessmentId),
    studentCode: normalizeStudentCode(payload.studentCode),
    releasedAssessmentId: payload.releasedAssessmentId,
    updatedAt: payload.updatedAt ?? Date.now(),
  });

  return NextResponse.json(saved);
}
