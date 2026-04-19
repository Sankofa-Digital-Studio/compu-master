import "server-only";
import { createHash, timingSafeEqual } from "crypto";
import { createTeacherSession, isTeacherSessionValid } from "@/lib/interventionStore";

export const TEACHER_ACCESS_COOKIE = "sankofa-teacher-access";
export const STUDENT_ACCESS_COOKIE = "sankofa-student-access";

function getTeacherAccessPin() {
  return process.env.TEACHER_ACCESS_PIN ?? "SANKOFA2040";
}

function getTeacherPinHash() {
  return process.env.TEACHER_ACCESS_PIN_HASH_SHA256?.trim().toLowerCase() ?? "";
}

function hashValue(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function safeStringEquals(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyTeacherPin(pin: string) {
  const normalizedPin = pin.trim();
  const configuredHash = getTeacherPinHash();

  if (configuredHash) {
    return safeStringEquals(hashValue(normalizedPin), configuredHash);
  }

  return safeStringEquals(normalizedPin, getTeacherAccessPin().trim());
}

export async function createTeacherAccessSessionToken() {
  const session = await createTeacherSession();
  return { token: session.token, expiresAt: session.expiresAt };
}

export async function hasTeacherAccessFromCookie(cookieValue?: string) {
  return isTeacherSessionValid(cookieValue);
}
