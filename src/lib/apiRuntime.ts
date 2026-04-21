import { NextRequest, NextResponse } from "next/server";

const DEFAULT_ALLOWED_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"];

type ApiMeta = {
  requestId: string;
};

function parseAllowedOrigins() {
  const raw = process.env.ALLOWED_ORIGINS?.trim();
  if (!raw) {
    return DEFAULT_ALLOWED_ORIGINS;
  }

  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function getRequestId(request: NextRequest) {
  return request.headers.get("x-request-id") || crypto.randomUUID();
}

function applyApiHeaders(response: NextResponse, request: NextRequest, requestId: string) {
  const origin = request.headers.get("origin");
  const allowedOrigins = parseAllowedOrigins();
  const allowOrigin = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

  response.headers.set("x-request-id", requestId);
  response.headers.set("cache-control", "no-store");
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("x-frame-options", "SAMEORIGIN");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  response.headers.set("access-control-allow-origin", allowOrigin);
  response.headers.set("access-control-allow-methods", "GET,POST,DELETE,OPTIONS");
  response.headers.set(
    "access-control-allow-headers",
    "Content-Type, X-Request-Id, Idempotency-Key"
  );
  response.headers.set("access-control-allow-credentials", "true");
}

export function jsonOk(
  payload: Record<string, unknown>,
  request: NextRequest,
  meta: ApiMeta,
  status = 200
) {
  const response = NextResponse.json(payload, { status });
  applyApiHeaders(response, request, meta.requestId);
  return response;
}

export function jsonError(
  request: NextRequest,
  meta: ApiMeta,
  status: number,
  error: string,
  details?: Record<string, unknown>
) {
  const response = NextResponse.json({ error, ...details }, { status });
  applyApiHeaders(response, request, meta.requestId);
  return response;
}

export function getApiMeta(request: NextRequest): ApiMeta {
  return { requestId: getRequestId(request) };
}

export function isSameOriginWrite(request: NextRequest) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(request.method)) {
    return true;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  return origin === request.nextUrl.origin;
}

export function parseJsonBody<T>(payload: unknown): T {
  if (!payload || typeof payload !== "object") {
    throw new Error("invalid_json_payload");
  }

  return payload as T;
}
