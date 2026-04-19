import "server-only";
import type { NextRequest } from "next/server";
import { getStudentSession } from "@/lib/interventionStore";
import {
  hasTeacherAccessFromCookie,
  STUDENT_ACCESS_COOKIE,
  TEACHER_ACCESS_COOKIE,
} from "@/lib/teacherAccess";

export async function getTeacherAccess(request: NextRequest) {
  return hasTeacherAccessFromCookie(
    request.cookies.get(TEACHER_ACCESS_COOKIE)?.value
  );
}

export async function getStudentAccessSession(request: NextRequest) {
  return getStudentSession(request.cookies.get(STUDENT_ACCESS_COOKIE)?.value);
}
