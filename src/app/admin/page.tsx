"use client";

import { useEffect, useMemo, useState } from "react";
import type { InterventionAssessment } from "@/lib/n5Intervention";
import type { AttemptState, SubjectCode } from "@/lib/interventionAttempt";
import type { ReleaseState } from "@/lib/interventionStore";
import type { InterventionSubjectDefinition } from "@/lib/interventionCatalog";

type AdminPayload = {
  attempts: AttemptState[];
  releases: ReleaseState[];
  subjects: InterventionSubjectDefinition[];
  storageMode?: "file" | "memory";
};

type StudentSummary = {
  subjectCode: SubjectCode;
  studentCode: string;
  latestAttempt: AttemptState | null;
  release: ReleaseState | null;
};

async function fetchAdminData() {
  const response = await fetch("/api/intervention/admin", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Failed to load admin data");
  }
  return (await response.json()) as AdminPayload;
}

async function updateRelease(
  studentCode: string,
  subjectCode: SubjectCode,
  releasedAssessmentId: string
) {
  const response = await fetch("/api/intervention/release", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ studentCode, subjectCode, releasedAssessmentId }),
  });

  if (!response.ok) {
    throw new Error("Failed to update release");
  }
}

export default function AdminPage() {
  const [data, setData] = useState<AdminPayload>({
    attempts: [],
    releases: [],
    subjects: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchAdminData()
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not load teacher control data.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const students = useMemo<StudentSummary[]>(() => {
    const studentMap = new Map<string, StudentSummary>();

    data.releases.forEach((release) => {
      studentMap.set(`${release.studentCode}::${release.subjectCode}`, {
        subjectCode: release.subjectCode,
        studentCode: release.studentCode,
        latestAttempt: null,
        release,
      });
    });

    data.attempts.forEach((attempt) => {
      const subjectCode = attempt.subjectCode ?? "n5";
      const key = `${attempt.studentCode}::${subjectCode}`;
      const existing = studentMap.get(key);
      if (!existing) {
        studentMap.set(key, {
          subjectCode,
          studentCode: attempt.studentCode,
          latestAttempt: attempt,
          release: null,
        });
        return;
      }

      if (
        !existing.latestAttempt ||
        attempt.updatedAt > existing.latestAttempt.updatedAt
      ) {
        existing.latestAttempt = attempt;
      }
    });

    return Array.from(studentMap.values()).sort((a, b) =>
      `${a.studentCode}-${a.subjectCode}`.localeCompare(`${b.studentCode}-${b.subjectCode}`)
    );
  }, [data]);

  const handleReleaseChange = async (
    studentCode: string,
    subjectCode: SubjectCode,
    releasedAssessmentId: string
  ) => {
    await updateRelease(studentCode, subjectCode, releasedAssessmentId);
    const refreshed = await fetchAdminData();
    setData(refreshed);
  };

  const assessmentsBySubject = useMemo(
    () =>
      Object.fromEntries(
        data.subjects.map((subject) => [subject.code, subject.assessments])
      ) as Record<SubjectCode, InterventionAssessment[]>,
    [data.subjects]
  );

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8 mt-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          Sankofa Digital Edu_Labs Teacher Control Panel
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-2">
          Inspect CAT, N5, and N6 student progress, leak patterns, and change
          which gate is released per student.
        </p>
      </div>

      {error ? <div className="mb-6 text-red-600">{error}</div> : null}
      {loading ? <div className="mb-6 text-slate-500">Loading admin data...</div> : null}
      {data.storageMode === "memory" ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
          Production fallback mode is active. Data is not yet on a durable managed backend.
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 dark:bg-zinc-950">
            <tr>
              <th className="px-4 py-3 text-left">Student</th>
              <th className="px-4 py-3 text-left">Subject</th>
              <th className="px-4 py-3 text-left">Released Gate</th>
              <th className="px-4 py-3 text-left">Latest Score</th>
              <th className="px-4 py-3 text-left">Latest Leaks</th>
              <th className="px-4 py-3 text-left">Change Release</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const score =
                student.latestAttempt?.score !== undefined &&
                student.latestAttempt?.total
                  ? `${Math.round(
                      (student.latestAttempt.score / student.latestAttempt.total) * 100
                    )}%`
                  : "No submission";

              const topLeak = Object.entries(
                student.latestAttempt?.leakCounts ?? {}
              )
                .sort((a, b) => b[1] - a[1])
                .slice(0, 2)
                .map(([leak, count]) => `${leak.replaceAll("_", " ")} (${count})`)
                .join(", ");

              const availableAssessments =
                assessmentsBySubject[student.subjectCode] ?? [];
              const fallbackAssessmentId = availableAssessments[0]?.id ?? "";

              return (
                <tr
                  key={`${student.studentCode}-${student.subjectCode}`}
                  className="border-t border-slate-200 dark:border-zinc-800"
                >
                  <td className="px-4 py-4 font-semibold">{student.studentCode}</td>
                  <td className="px-4 py-4 uppercase">{student.subjectCode}</td>
                  <td className="px-4 py-4">
                    {student.release?.releasedAssessmentId ?? fallbackAssessmentId}
                  </td>
                  <td className="px-4 py-4">{score}</td>
                  <td className="px-4 py-4">{topLeak || "No leak data yet"}</td>
                  <td className="px-4 py-4">
                    <select
                      className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2"
                      value={student.release?.releasedAssessmentId ?? fallbackAssessmentId}
                      onChange={(e) =>
                        void handleReleaseChange(
                          student.studentCode,
                          student.subjectCode,
                          e.target.value
                        )
                      }
                    >
                      {availableAssessments.map((assessment) => (
                        <option key={assessment.id} value={assessment.id}>
                          {assessment.code}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
