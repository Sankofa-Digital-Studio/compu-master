import { NextRequest } from "next/server";
import {
  createTeacherAccessSessionToken,
  TEACHER_ACCESS_COOKIE,
  verifyTeacherPin,
} from "@/lib/teacherAccess";
import { checkRateLimit } from "@/lib/rateLimit";
import { getApiMeta, isSameOriginWrite, jsonError, jsonOk } from "@/lib/apiRuntime";
import { logRequest } from "@/lib/requestLog";

export async function OPTIONS(request: NextRequest) {
  return jsonOk({ ok: true }, request, getApiMeta(request));
}

export async function POST(request: NextRequest) {
  const meta = getApiMeta(request);
  const rateLimit = checkRateLimit(request, "teacher-access:pin", 10, 60_000);
  if (!rateLimit.allowed) {
    return jsonError(request, meta, 429, "rate_limited", {
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    });
  }

  if (!isSameOriginWrite(request)) {
    return jsonError(request, meta, 403, "csrf_origin_rejected");
  }

  const payload = (await request.json()) as { pin?: string; next?: string };

  if (!payload.pin || !verifyTeacherPin(payload.pin)) {
    logRequest("error", {
      requestId: meta.requestId,
      route: "/api/teacher-access",
      error: "invalid_pin",
    });
    return jsonError(request, meta, 401, "invalid_pin");
  }

  const response = jsonOk(
    {
    ok: true,
    next: payload.next && payload.next.startsWith("/") ? payload.next : "/admin",
    },
    request,
    meta
  );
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
