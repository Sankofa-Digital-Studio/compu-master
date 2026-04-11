import { NextRequest, NextResponse } from "next/server";
import { getAttempt, getStorageMode, saveAttempt } from "@/lib/interventionStore";
import {
  AttemptState,
  normalizeStudentCode,
} from "@/lib/interventionAttempt";
import { resolveSubjectCode } from "@/lib/interventionCatalog";

export async function GET(request: NextRequest) {
  const studentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const assessmentId = request.nextUrl.searchParams.get("assessmentId") ?? "";

  if (!studentCode || !assessmentId) {
    return NextResponse.json(
      { error: "studentCode and assessmentId are required" },
      { status: 400 }
    );
  }

  const attempt = await getAttempt(studentCode, assessmentId);
  const storageMode = await getStorageMode();
  return NextResponse.json({ attempt, storageMode });
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as AttemptState;

  if (!payload.studentCode || !payload.assessmentId) {
    return NextResponse.json(
      { error: "studentCode and assessmentId are required" },
      { status: 400 }
    );
  }

  const attempt: AttemptState = {
    ...payload,
    subjectCode: resolveSubjectCode(payload.subjectCode, payload.assessmentId),
    studentCode: normalizeStudentCode(payload.studentCode),
    updatedAt: payload.updatedAt ?? Date.now(),
  };

  const saved = await saveAttempt(attempt);
  return NextResponse.json(saved);
}
