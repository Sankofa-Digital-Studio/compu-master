import { NextRequest, NextResponse } from "next/server";

const DEV_BYPASS_COOKIE = "sankofa-dev-bypass-v2";
const DEV_BYPASS_PASSCODE = "9410295183083";

export async function POST(request: NextRequest) {
  const payload = (await request.json().catch(() => ({}))) as { passcode?: string };
  if ((payload.passcode ?? "").trim() !== DEV_BYPASS_PASSCODE) {
    return NextResponse.json({ error: "invalid_passcode" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(DEV_BYPASS_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}

