"use client";

import { useEffect, useMemo, useState } from "react";
import type { AttemptState } from "@/lib/interventionAttempt";
import type { StudentIdentity } from "@/lib/studentIdentity";

type Payload = {
  attempts: AttemptState[];
  identities: StudentIdentity[];
};

export default function AdminCriticalCockpitPage() {
  const [data, setData] = useState<Payload>({ attempts: [], identities: [] });
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/intervention/admin", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("load_failed"))))
      .then((payload) => {
        if (!cancelled) {
          setData({ attempts: payload.attempts ?? [], identities: payload.identities ?? [] });
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not load critical cockpit.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const criticalRows = useMemo(() => {
    const byStudent = new Map<string, AttemptState>();
    for (const attempt of data.attempts) {
      const key = `${attempt.studentCode}::${attempt.subjectCode ?? "n5"}`;
      const existing = byStudent.get(key);
      if (!existing || (attempt.updatedAt ?? 0) > (existing.updatedAt ?? 0)) {
        byStudent.set(key, attempt);
      }
    }
    return Array.from(byStudent.entries())
      .map(([key, attempt]) => {
        const [studentCode, subjectCode] = key.split("::");
        const percent =
          attempt.result?.percent ??
          (attempt.total ? Math.round(((attempt.score ?? 0) / attempt.total) * 100) : null);
        const readiness = attempt.result?.readinessBand ?? "not_submitted";
        const critical = readiness === "critical" || (percent !== null && percent <= 40);
        if (!critical) return null;
        const identity = data.identities.find(
          (item) => item.studentCode === studentCode && item.subjectCode === subjectCode
        );
        return {
          studentCode,
          subjectCode,
          learner:
            `${identity?.firstName ?? ""} ${identity?.lastName ?? ""}`.trim() || studentCode,
          percent,
          readiness,
          assessmentId: attempt.assessmentId,
        };
      })
      .filter(Boolean)
      .sort((a, b) => ((a?.percent ?? 999) - (b?.percent ?? 999))) as Array<{
      studentCode: string;
      subjectCode: string;
      learner: string;
      percent: number | null;
      readiness: string;
      assessmentId: string;
    }>;
  }, [data.attempts, data.identities]);

  return (
    <div className="mx-auto mt-6 max-w-5xl p-4 sm:p-8">
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/40 dark:bg-red-950/20">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Critical-Only Cockpit</h1>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          Fast exam-week triage view for learners in critical readiness range only.
        </p>
      </div>
      {error ? <div className="mt-4 text-sm text-red-700">{error}</div> : null}
      <div className="mt-4 space-y-3">
        {criticalRows.length ? (
          criticalRows.map((row) => (
            <div
              key={`${row.studentCode}-${row.subjectCode}`}
              className="rounded-xl border border-red-200 bg-white px-4 py-3 text-sm dark:border-red-900/40 dark:bg-zinc-900"
            >
              <div className="font-bold text-slate-900 dark:text-white">{row.learner}</div>
              <div className="mt-1 text-slate-600 dark:text-slate-300">
                {row.subjectCode.toUpperCase()} • {row.assessmentId} •{" "}
                {row.percent === null ? "--" : `${row.percent}%`} ({row.readiness})
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 px-4 py-4 text-sm text-slate-500 dark:border-zinc-700">
            No critical learners at the moment.
          </div>
        )}
      </div>
    </div>
  );
}

