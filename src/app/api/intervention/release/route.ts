import { NextRequest, NextResponse } from "next/server";
import {
  getRelease,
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
    return NextResponse.json({ release });
  }

  const releases = await listReleases();
  return NextResponse.json({ releases });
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

  const release = await saveRelease({
    studentCode: normalizeStudentCode(payload.studentCode),
    releasedAssessmentId: payload.releasedAssessmentId,
    updatedAt: payload.updatedAt ?? Date.now(),
  });

  return NextResponse.json({ release });
}
