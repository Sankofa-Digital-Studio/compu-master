"use client";

import { useState, useCallback } from "react";
import {
  buildStudentAccessHref,
  ensureStudentServerSession,
} from "@/lib/studentSession";
import type { SubjectCode } from "@/lib/interventionAttempt";

type UseStudentAccessRoutingParams = {
  subjectCode?: string | null;
  lockedSubjectCode?: string | null;
  lockedStudentCode?: string | null;
};

export function useStudentAccessRouting({
  subjectCode,
  lockedSubjectCode,
  lockedStudentCode,
}: UseStudentAccessRoutingParams) {
  const [routeChecking, setRouteChecking] = useState(false);

  const openWithSessionPreflight = useCallback(
    async (target: "dashboard" | "practice") => {
      const fallbackSubject = subjectCode ?? lockedSubjectCode ?? "n5";
      const targetPath = `/${target}?subject=${encodeURIComponent(fallbackSubject)}`;
      if (!lockedStudentCode) {
        window.location.href = buildStudentAccessHref(fallbackSubject, targetPath);
        return;
      }
      setRouteChecking(true);
      try {
        const response = await fetch("/api/intervention/student-session", {
          method: "GET",
          cache: "no-store",
        });
        if (!response.ok) {
          const restored = await ensureStudentServerSession();
          window.location.href = restored
            ? targetPath
            : buildStudentAccessHref(fallbackSubject, targetPath);
          return;
        }
        const payload = (await response.json()) as {
          active?: boolean;
          session?: { studentCode?: string; subjectCode?: string } | null;
        };
        const activeSession = Boolean(payload.active && payload.session?.studentCode);
        const resolvedSubject =
          payload.session?.subjectCode ?? lockedSubjectCode ?? fallbackSubject;
        if (!activeSession) {
          const restored = await ensureStudentServerSession();
          window.location.href = restored
            ? `/${target}?subject=${resolvedSubject}`
            : buildStudentAccessHref(
                resolvedSubject as SubjectCode,
                `/${target}?subject=${resolvedSubject}`
              );
          return;
        }
        window.location.href = `/${target}?subject=${resolvedSubject}`;
      } catch {
        const restored = await ensureStudentServerSession();
        window.location.href = restored
          ? targetPath
          : buildStudentAccessHref(fallbackSubject, targetPath);
      } finally {
        setRouteChecking(false);
      }
    },
    [subjectCode, lockedSubjectCode, lockedStudentCode]
  );

  return {
    routeChecking,
    openWithSessionPreflight,
  };
}

