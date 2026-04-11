"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import SubjectSwitcher from "@/components/SubjectSwitcher";
import { getReadinessLabel, interventionRubric } from "@/lib/n5Intervention";
import {
  getDefaultAssessmentId,
  getSubjectDefinition,
  interventionLeakGuidance,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import {
  type AttemptState,
  type SubjectCode,
  normalizeStudentCode,
} from "@/lib/interventionAttempt";
import {
  readStoredStudentCode,
  readStoredSubjectCode,
  writeStoredStudentCode,
  writeStoredSubjectCode,
} from "@/lib/studentSession";

type ReleaseState = {
  subjectCode: SubjectCode;
  studentCode: string;
  releasedAssessmentId: string;
  updatedAt: number;
};

type StorageMode = "file" | "memory";

function readStoredCode() {
  return readStoredStudentCode();
}

async function fetchRelease(studentCode: string, subjectCode: SubjectCode) {
  const response = await fetch(
    `/api/intervention/release?studentCode=${encodeURIComponent(studentCode)}&subjectCode=${encodeURIComponent(subjectCode)}`,
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error("Failed to load release");
  }

  return (await response.json()) as {
    release: ReleaseState | null;
    storageMode?: StorageMode;
  };
}

async function fetchAttempt(
  studentCode: string,
  subjectCode: SubjectCode,
  assessmentId: string
) {
  const response = await fetch(
    `/api/intervention/attempt?studentCode=${encodeURIComponent(studentCode)}&assessmentId=${encodeURIComponent(assessmentId)}&subjectCode=${encodeURIComponent(subjectCode)}`,
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error("Failed to load attempt");
  }

  return (await response.json()) as {
    attempt: AttemptState | null;
    storageMode?: StorageMode;
  };
}

function DashboardPageContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const subject = getSubjectDefinition(subjectCode);
  const assessments = subject.assessments;

  const [studentCode, setStudentCode] = useState(() => readStoredCode());
  const [studentCodeDraft, setStudentCodeDraft] = useState(() => readStoredCode());
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode | null>(null);
  const [loading, setLoading] = useState(() => Boolean(readStoredCode()));
  const [error, setError] = useState("");

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);

  useEffect(() => {
    if (!studentCode) {
      setLoading(false);
      setRelease(null);
      setAttempt(null);
      return;
    }

    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const releaseData = await fetchRelease(studentCode, subjectCode);
        const nextRelease = releaseData.release;
        const releasedAssessmentId =
          nextRelease?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
        const attemptData = await fetchAttempt(
          studentCode,
          subjectCode,
          releasedAssessmentId
        );

        if (cancelled) {
          return;
        }

        setRelease(nextRelease);
        setAttempt(attemptData.attempt);
        setStorageMode(attemptData.storageMode ?? releaseData.storageMode ?? null);
      } catch {
        if (!cancelled) {
          setError("Could not load synced intervention data.");
          setRelease(null);
          setAttempt(null);
          setStorageMode(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [studentCode, subjectCode]);

  const applyStudentCode = () => {
    const normalized = normalizeStudentCode(studentCodeDraft);
    if (!normalized) {
      return;
    }

    writeStoredStudentCode(normalized);
    setStudentCode(normalized);
    setStudentCodeDraft(normalized);
    setRelease(null);
    setAttempt(null);
    setLoading(true);
    setError("");
  };

  const activeAssessmentId =
    release?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
  const activeAssessment =
    assessments.find((assessment) => assessment.id === activeAssessmentId) ??
    assessments[0];
  const score = attempt?.score ?? 0;
  const total = attempt?.total ?? activeAssessment.questions?.length ?? 0;
  const readiness =
    attempt?.result?.percent ??
    (total > 0 ? Math.round((score / total) * 100) : 0);
  const readinessLabel = getReadinessLabel(
    attempt?.result?.readinessBand ?? "critical"
  );
  const topLeaks = useMemo(
    () =>
      Object.entries(attempt?.leakCounts ?? {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3),
    [attempt]
  );

  return (
    <div className="mx-auto mt-6 max-w-6xl p-4 sm:p-8">
      <div className="mb-10 flex flex-col items-start justify-between gap-4">
        <div>
          <h1 className="mb-2 text-3xl font-bold text-slate-900 dark:text-white">
            {subject.title} Dashboard
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            {subject.description}
          </p>
        </div>
        <div className="flex w-full flex-col gap-3">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
          <div className="flex w-full gap-3 md:w-auto">
            <input
              value={studentCodeDraft}
              onChange={(e) => setStudentCodeDraft(e.target.value)}
              placeholder="Enter student code"
              className="min-w-56 rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              onClick={applyStudentCode}
              className="rounded-lg bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700"
            >
              Load
            </button>
          </div>
        </div>
      </div>

      {!studentCode ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-3 text-2xl font-bold text-slate-900 dark:text-white">
            Student code required
          </h2>
          <p className="mb-6 text-slate-600 dark:text-slate-400">
            Each student must use the same code in class and at home. That code
            is the sync key for release state, timing, and locked results.
          </p>
          <div className="flex max-w-xl gap-3">
            <input
              value={studentCodeDraft}
              onChange={(e) => setStudentCodeDraft(e.target.value)}
              placeholder={`Example: ${subject.code.toUpperCase()}-THABO-01`}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              onClick={applyStudentCode}
              className="rounded-lg bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700"
            >
              Save Code
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-6 text-sm text-slate-500">
            Active student code:{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {studentCode}
            </span>
          </div>

          {error ? <div className="mb-6 text-red-600">{error}</div> : null}
          {loading ? (
            <div className="mb-6 text-slate-500">
              Loading synced intervention state...
            </div>
          ) : null}
          {storageMode === "memory" ? (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
              Temporary storage mode is active. Durable managed backend storage
              is not configured yet.
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h3 className="mb-1 text-sm font-medium text-slate-500">
                    Released Gate
                  </h3>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {activeAssessment.code}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {activeAssessment.title}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h3 className="mb-1 text-sm font-medium text-slate-500">
                    Readiness
                  </h3>
                  <div className="text-3xl font-bold text-slate-900 dark:text-white">
                    {readiness}%
                  </div>
                  <p className="mt-2 text-sm font-semibold text-amber-600">
                    {readinessLabel}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {attempt?.submittedAt
                      ? "Saved from locked submission"
                      : "No completed submission for this gate"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h3 className="mb-1 text-sm font-medium text-slate-500">
                    Target Window
                  </h3>
                  <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    Next 2 Weeks
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="mb-6 text-xl font-bold text-slate-900 dark:text-white">
                  Gate Release Sequence
                </h2>
                <div className="space-y-6">
                  {assessments.map((assessment) => {
                    let status: "completed" | "available" | "locked" = "locked";

                    if (assessment.id === activeAssessmentId) {
                      status = attempt?.submittedAt ? "completed" : "available";
                    } else {
                      const activeIndex = assessments.findIndex(
                        (item) => item.id === activeAssessmentId
                      );
                      const currentIndex = assessments.findIndex(
                        (item) => item.id === assessment.id
                      );
                      if (currentIndex < activeIndex) {
                        status = "completed";
                      }
                    }

                    return (
                      <div key={assessment.id}>
                        <div className="mb-2 flex items-center justify-between gap-4">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {assessment.code}: {assessment.title}
                          </span>
                          <span
                            className={`text-sm font-bold ${
                              status === "completed"
                                ? "text-green-600"
                                : status === "available"
                                  ? "text-amber-600"
                                  : "text-slate-400"
                            }`}
                          >
                            {status.toUpperCase()}
                          </span>
                        </div>
                        <p className="mb-2 text-sm text-slate-500">
                          {assessment.description}
                        </p>
                        <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-zinc-800">
                          <div
                            className={`h-2.5 rounded-full ${
                              status === "completed"
                                ? "bg-green-600"
                                : status === "available"
                                  ? "bg-amber-500"
                                  : "bg-slate-400"
                            }`}
                            style={{
                              width:
                                status === "completed"
                                  ? "100%"
                                  : status === "available"
                                    ? "18%"
                                    : "0%",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
                  Active Gate Focus
                </h2>
                <p className="mb-4 text-slate-600 dark:text-slate-400">
                  {activeAssessment.target}
                </p>
                <div className="space-y-3">
                  {activeAssessment.rubricFocus.map((focus) => (
                    <div
                      key={focus}
                      className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:bg-zinc-950 dark:text-slate-300"
                    >
                      {focus}
                    </div>
                  ))}
                </div>
                {!activeAssessment.questions ? (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
                    This gate has been released but the live assessment build is
                    not yet loaded. Teacher release is ahead of implementation.
                  </div>
                ) : null}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="mb-6 text-xl font-bold text-slate-900 dark:text-white">
                  Rubric Control Areas
                </h2>
                <div className="space-y-4">
                  {interventionRubric.map((item) => (
                    <div key={item.title}>
                      <div className="font-medium text-slate-700 dark:text-slate-300">
                        {item.title}
                      </div>
                      <p className="text-sm text-slate-500">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {attempt?.result?.rubricScores?.length ? (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h2 className="mb-6 text-xl font-bold text-slate-900 dark:text-white">
                    Weighted Result Breakdown
                  </h2>
                  <div className="space-y-4">
                    {attempt.result.rubricScores.map((item) => {
                      const itemPercent =
                        item.available > 0
                          ? Math.round((item.earned / item.available) * 100)
                          : 0;

                      return (
                        <div key={item.code}>
                          <div className="mb-2 flex items-center justify-between gap-4">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {item.title}
                            </span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {item.earned}/{item.available} ({itemPercent}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-zinc-800">
                            <div
                              className="h-2.5 rounded-full bg-blue-600"
                              style={{ width: `${itemPercent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-8">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-800 dark:bg-amber-900/20">
                <h2 className="mb-2 text-xl font-bold text-amber-900 dark:text-amber-100">
                  Leak Report
                </h2>
                <p className="mb-6 text-sm text-amber-800 dark:text-amber-300">
                  The system exposes where marks are leaking. Recovery remains
                  teacher-directed.
                </p>

                <div className="space-y-4">
                  {topLeaks.length > 0 ? (
                    topLeaks.map(([leak, count]) => (
                      <div
                        key={leak}
                        className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <h4 className="mb-1 font-semibold text-slate-900 dark:text-white">
                          {interventionLeakGuidance[
                            leak as keyof typeof interventionLeakGuidance
                          ]?.title ?? leak.replaceAll("_", " ")}
                        </h4>
                        <p className="text-xs text-slate-500">
                          Triggered {count} time{count === 1 ? "" : "s"} in the
                          released gate.
                        </p>
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                          {interventionLeakGuidance[
                            leak as keyof typeof interventionLeakGuidance
                          ]?.action ??
                            "Teacher review should define the next targeted remediation task."}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                      <h4 className="mb-1 font-semibold text-slate-900 dark:text-white">
                        No saved leak data yet
                      </h4>
                      <p className="text-xs text-slate-500">
                        Complete the released gate to generate the first leak
                        profile.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
                  Enforcement Mode
                </h2>
                <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                  <p>Only the teacher-released gate is active.</p>
                  <p>The timer does not reset after start.</p>
                  <p>Students do not self-select another exercise.</p>
                  <p>
                    Critical deductions now reduce readiness even when some
                    answers are correct.
                  </p>
                </div>
              </div>

              {attempt?.result?.deductions?.length ? (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
                    Critical Deductions
                  </h2>
                  <div className="space-y-3">
                    {attempt.result.deductions.map((item) => (
                      <div
                        key={item.code}
                        className="rounded-lg bg-slate-50 px-4 py-3 dark:bg-zinc-950"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {item.label}
                          </span>
                          <span className="text-sm font-bold text-red-600">
                            -{item.points}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
                  Recovery Entry Point
                </h2>
                <Link
                  href={{ pathname: "/practice", query: { subject: subjectCode } }}
                  className="block w-full rounded-lg border-2 border-slate-200 py-3 text-center font-medium text-slate-700 transition-colors hover:border-slate-300 dark:border-zinc-700 dark:text-slate-300 dark:hover:border-zinc-600"
                >
                  View Teacher-Controlled Practice Tracks
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading dashboard...</div>}>
      <DashboardPageContent />
    </Suspense>
  );
}
