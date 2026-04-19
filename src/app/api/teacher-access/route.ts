import { NextResponse } from "next/server";
import {
  createTeacherAccessSessionToken,
  TEACHER_ACCESS_COOKIE,
  verifyTeacherPin,
} from "@/lib/teacherAccess";

export async function POST(request: Request) {
  const payload = (await request.json()) as { pin?: string; next?: string };

  if (!payload.pin || !verifyTeacherPin(payload.pin)) {
    return NextResponse.json({ ok: false, error: "Invalid PIN" }, { status: 401 });
  }

  const response = NextResponse.json({
    ok: true,
    next: payload.next && payload.next.startsWith("/") ? payload.next : "/admin",
  });
  const session = await createTeacherAccessSessionToken();

  response.cookies.set(TEACHER_ACCESS_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return response;
}
