import { NextRequest, NextResponse } from "next/server";
import { revokeTeacherSession } from "@/lib/interventionStore";
import { hasTeacherAccessFromCookie, TEACHER_ACCESS_COOKIE } from "@/lib/teacherAccess";

async function clearTeacherSession(request: NextRequest) {
  const token = request.cookies.get(TEACHER_ACCESS_COOKIE)?.value;
  const revoked = await revokeTeacherSession(token);
  const response = NextResponse.json({ ok: true, revoked });
  response.cookies.set(TEACHER_ACCESS_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  return clearTeacherSession(request);
}

export async function POST(request: NextRequest) {
  return clearTeacherSession(request);
}

export async function GET(request: NextRequest) {
  const active = await hasTeacherAccessFromCookie(
    request.cookies.get(TEACHER_ACCESS_COOKIE)?.value
  );
  return NextResponse.json({ active });
}
