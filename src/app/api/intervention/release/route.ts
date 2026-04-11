import { NextRequest, NextResponse } from "next/server";
import {
  getRelease,
  getStorageMode,
  listReleases,
  saveRelease,
} from "@/lib/interventionStore";
import { normalizeStudentCode } from "@/lib/interventionAttempt";

export async function GET(request: NextRequest) {
  const studentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );

  if (studentCode) {
    const release = await getRelease(studentCode);
    const storageMode = await getStorageMode();
    return NextResponse.json({ release, storageMode });
  }

  const releases = await listReleases();
  const storageMode = await getStorageMode();
  return NextResponse.json({ releases, storageMode });
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as {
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
    studentCode: normalizeStudentCode(payload.studentCode),
    releasedAssessmentId: payload.releasedAssessmentId,
    updatedAt: payload.updatedAt ?? Date.now(),
  });

  return NextResponse.json(saved);
}
