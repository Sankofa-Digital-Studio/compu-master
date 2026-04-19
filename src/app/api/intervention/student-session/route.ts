import { NextRequest, NextResponse } from "next/server";
import {
  revokeStudentSession,
  saveInterventionEvent,
} from "@/lib/interventionStore";
import { getStudentAccessSession } from "@/lib/routeAuth";
import { STUDENT_ACCESS_COOKIE } from "@/lib/teacherAccess";

async function clearStudentSession(request: NextRequest) {
  const studentSession = await getStudentAccessSession(request);
  const token = request.cookies.get(STUDENT_ACCESS_COOKIE)?.value;
  const revoked = await revokeStudentSession(token);

  if (studentSession) {
    await saveInterventionEvent({
      eventName: "student_lock_cleared",
      actor: "student",
      studentCode: studentSession.studentCode,
      subjectCode: studentSession.subjectCode,
      metadata: {
        revoked,
        reason: "explicit_logout_endpoint",
      },
    });
  }

  const response = NextResponse.json({ ok: true, revoked });
  response.cookies.set(STUDENT_ACCESS_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}

export async function DELETE(request: NextRequest) {
  return clearStudentSession(request);
}

export async function POST(request: NextRequest) {
  return clearStudentSession(request);
}

