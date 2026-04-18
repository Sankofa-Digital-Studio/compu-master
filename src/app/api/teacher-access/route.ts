import { NextResponse } from "next/server";
import {
  createTeacherAccessToken,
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

  response.cookies.set(TEACHER_ACCESS_COOKIE, createTeacherAccessToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return response;
}
