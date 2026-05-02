import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const TEACHER_ACCESS_COOKIE = "sankofa-teacher-access";
const STUDENT_ACCESS_COOKIE = "sankofa-student-access";
const DEV_BYPASS_COOKIE = "sankofa-dev-bypass-v2";
const API_PREFIX = "/api/";
const STUDENT_PROTECTED_PATHS = ["/dashboard", "/exam", "/practice", "/resources"];
const SITE_BLOCKED = true;
const MAINTENANCE_PATH = "/maintenance";
const MAINTENANCE_UNLOCK_API = "/api/maintenance-unlock";

function applySecurityHeaders(response: NextResponse, requestId: string) {
  response.headers.set("x-request-id", requestId);
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("x-frame-options", "SAMEORIGIN");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
}

function applyCorsHeaders(request: NextRequest, response: NextResponse) {
  const fallbackOrigin = "http://localhost:3000";
  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? fallbackOrigin)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  const requestOrigin = request.headers.get("origin");
  const allowOrigin =
    requestOrigin && allowedOrigins.includes(requestOrigin)
      ? requestOrigin
      : allowedOrigins[0];
  response.headers.set("access-control-allow-origin", allowOrigin);
  response.headers.set("access-control-allow-methods", "GET,POST,DELETE,OPTIONS");
  response.headers.set(
    "access-control-allow-headers",
    "Content-Type, X-Request-Id, Idempotency-Key"
  );
  response.headers.set("access-control-allow-credentials", "true");
}

export function middleware(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") || crypto.randomUUID();
  const pathname = request.nextUrl.pathname;

  if (SITE_BLOCKED) {
    const bypassEnabled = request.cookies.get(DEV_BYPASS_COOKIE)?.value === "1";
    const allowWhenBlocked =
      pathname === MAINTENANCE_PATH ||
      pathname.startsWith(MAINTENANCE_UNLOCK_API) ||
      pathname.startsWith("/_next/") ||
      pathname === "/favicon.ico" ||
      pathname === "/manifest.webmanifest";

    if (!bypassEnabled && !allowWhenBlocked) {
      const response = NextResponse.redirect(new URL(MAINTENANCE_PATH, request.url));
      applySecurityHeaders(response, requestId);
      return response;
    }

    if (bypassEnabled && pathname === MAINTENANCE_PATH) {
      const response = NextResponse.redirect(new URL("/students", request.url));
      applySecurityHeaders(response, requestId);
      return response;
    }
  }

  if (request.nextUrl.pathname.startsWith(API_PREFIX) && request.method === "OPTIONS") {
    const response = new NextResponse(null, { status: 204 });
    applySecurityHeaders(response, requestId);
    applyCorsHeaders(request, response);
    return response;
  }

  if (
    STUDENT_PROTECTED_PATHS.some((prefix) =>
      request.nextUrl.pathname.startsWith(prefix)
    )
  ) {
    const teacherToken = request.cookies.get(TEACHER_ACCESS_COOKIE)?.value;
    const studentToken = request.cookies.get(STUDENT_ACCESS_COOKIE)?.value;
    if (!teacherToken && !studentToken) {
      const url = new URL("/students", request.url);
      url.searchParams.set("next", request.nextUrl.pathname);
      const response = NextResponse.redirect(url);
      applySecurityHeaders(response, requestId);
      return response;
    }
  }

  if (!request.nextUrl.pathname.startsWith("/admin")) {
    const response = NextResponse.next();
    applySecurityHeaders(response, requestId);
    if (request.nextUrl.pathname.startsWith(API_PREFIX)) {
      applyCorsHeaders(request, response);
    }
    return response;
  }

  const token = request.cookies.get(TEACHER_ACCESS_COOKIE)?.value;
  if (token) {
    const response = NextResponse.next();
    applySecurityHeaders(response, requestId);
    return response;
  }

  const url = new URL("/teacher-access", request.url);
  url.searchParams.set("next", request.nextUrl.pathname);
  const response = NextResponse.redirect(url);
  applySecurityHeaders(response, requestId);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
