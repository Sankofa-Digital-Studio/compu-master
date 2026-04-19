import { NextRequest, NextResponse } from "next/server";
import {
  bulkClaimStudentIdentities,
  claimStudentIdentity,
  getStorageMode,
  listStudentIdentities,
} from "@/lib/interventionStore";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import {
  hasTeacherAccessFromCookie,
  TEACHER_ACCESS_COOKIE,
} from "@/lib/teacherAccess";

export async function GET(request: NextRequest) {
  const subjectCodeParam = request.nextUrl.searchParams.get("subjectCode");
  const subjectCode = subjectCodeParam
    ? resolveSubjectCode(subjectCodeParam, null)
    : undefined;
  const identities = await listStudentIdentities(subjectCode);
  const storageMode = await getStorageMode();

  return NextResponse.json({ identities, storageMode });
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as {
    subjectCode: string;
    allocatedNumber: string;
    firstName?: string;
    lastName?: string;
    studentCode?: string;
    deviceId?: string;
    verificationLastName?: string;
    verificationAllocatedNumber?: string;
    students?: Array<{
      subjectCode: string;
      allocatedNumber: string;
      firstName: string;
      lastName: string;
    }>;
  };

  const teacherAccess = hasTeacherAccessFromCookie(
    request.cookies.get(TEACHER_ACCESS_COOKIE)?.value
  );

  try {
    if (payload.students?.length) {
      if (!teacherAccess) {
        return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
      }

      const identities = await bulkClaimStudentIdentities(
        payload.students.map((student) => ({
          subjectCode: resolveSubjectCode(student.subjectCode, null),
          allocatedNumber: student.allocatedNumber,
          firstName: student.firstName,
          lastName: student.lastName,
        }))
      );
      const storageMode = await getStorageMode();
      return NextResponse.json({ identities, storageMode });
    }

    if ((payload.firstName || payload.lastName) && !teacherAccess) {
      return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
    }

    const claimed = await claimStudentIdentity({
      subjectCode: resolveSubjectCode(payload.subjectCode, null),
      allocatedNumber: payload.allocatedNumber,
      firstName: payload.firstName,
      lastName: payload.lastName,
      studentCode: payload.studentCode,
      deviceId: payload.deviceId,
      verificationLastName: payload.verificationLastName,
      verificationAllocatedNumber: payload.verificationAllocatedNumber,
    });

    return NextResponse.json(claimed);
  } catch (error) {
    const code = error instanceof Error ? error.message : "student_claim_failed";
    const status =
      code === "verification_required" || code === "registration_fields_required"
        ? 400
        : 500;

    return NextResponse.json({ error: code }, { status });
  }
}
