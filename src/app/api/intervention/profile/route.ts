import { NextRequest, NextResponse } from "next/server";
import {
  getStorageMode,
  getStudentProfile,
  saveStudentProfile,
} from "@/lib/interventionStore";
import { normalizeStudentCode } from "@/lib/interventionAttempt";
import {
  supportsAcademicProfile,
  type StudentAcademicProfile,
} from "@/lib/studentPerformance";
import { resolveSubjectCode } from "@/lib/interventionCatalog";

export async function GET(request: NextRequest) {
  const studentCode = normalizeStudentCode(
    request.nextUrl.searchParams.get("studentCode") ?? ""
  );
  const subjectCode = resolveSubjectCode(
    request.nextUrl.searchParams.get("subjectCode"),
    null
  );

  if (!studentCode) {
    return NextResponse.json(
      { error: "studentCode is required" },
      { status: 400 }
    );
  }

  if (!supportsAcademicProfile(subjectCode)) {
    return NextResponse.json({ profile: null, storageMode: await getStorageMode() });
  }

  const profile = await getStudentProfile(studentCode, subjectCode);
  const storageMode = await getStorageMode();
  return NextResponse.json({ profile, storageMode });
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as StudentAcademicProfile;
  const subjectCode = resolveSubjectCode(payload.subjectCode, null);

  if (!payload.studentCode || !supportsAcademicProfile(subjectCode)) {
    return NextResponse.json(
      { error: "studentCode and an N5 or N6 subjectCode are required" },
      { status: 400 }
    );
  }

  const saved = await saveStudentProfile({
    ...payload,
    subjectCode,
    studentCode: normalizeStudentCode(payload.studentCode),
    updatedAt: payload.updatedAt ?? Date.now(),
  });

  return NextResponse.json(saved);
}
