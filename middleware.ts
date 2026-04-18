import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isTeacherAccessTokenValid, TEACHER_ACCESS_COOKIE } from "@/lib/teacherAccess";

export function middleware(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(TEACHER_ACCESS_COOKIE)?.value;
  if (isTeacherAccessTokenValid(token)) {
    return NextResponse.next();
  }

  const url = new URL("/teacher-access", request.url);
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*"],
};
