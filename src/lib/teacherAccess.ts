export const TEACHER_ACCESS_COOKIE = "sankofa-teacher-access";

function getTeacherAccessPin() {
  return process.env.TEACHER_ACCESS_PIN ?? "SANKOFA2040";
}

export function verifyTeacherPin(pin: string) {
  return pin.trim() === getTeacherAccessPin();
}

export function createTeacherAccessToken() {
  return process.env.TEACHER_ACCESS_TOKEN ?? "sankofa-teacher-ok";
}

export function isTeacherAccessTokenValid(token?: string) {
  return Boolean(token) && token === createTeacherAccessToken();
}

export function hasTeacherAccessFromCookie(cookieValue?: string) {
  return isTeacherAccessTokenValid(cookieValue);
}
