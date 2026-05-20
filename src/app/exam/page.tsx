"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import AssetCollection from "@/components/AssetCollection";
import ExpandableSection from "@/components/ExpandableSection";
import LearnerProgressRibbon from "@/components/LearnerProgressRibbon";
import MobilePriorityPanel from "@/components/MobilePriorityPanel";
import StudentHelpFab from "@/components/StudentHelpFab";
import SupportDetailPanel from "@/components/SupportDetailPanel";
import SubjectSwitcher from "@/components/SubjectSwitcher";
import {
  getReadinessLabel,
  type InterventionQuestion,
  scoreAttempt,
} from "@/lib/n5Intervention";
import { getReadinessPlainLanguage } from "@/lib/readinessLanguage";
import {
  getDefaultAssessmentId,
  getSubjectDefinition,
  interventionLeakGuidance,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import {
  type AttemptState,
  type SubjectCode,
} from "@/lib/interventionAttempt";
import {
  readStoredAllocatedNumber,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCode,
  recoverStudentAccessOrRedirect,
  writeStoredSubjectCode,
} from "@/lib/studentSession";

type ReleaseState = {
  subjectCode: SubjectCode;
  studentCode: string;
  releasedAssessmentId: string;
  updatedAt: number;
};

type StorageMode = "file" | "memory";
const STUDENT_ACCESS_REQUIRED = "student_access_required";

function getNow() {
  return Date.now();
}

function readStoredCode() {
  return readStoredStudentCode();
}

async function loadRelease(studentCode: string, subjectCode: SubjectCode) {
  const response = await fetch(
    `/api/intervention/release?studentCode=${encodeURIComponent(studentCode)}&subjectCode=${encodeURIComponent(subjectCode)}`,
    { cache: "no-store" }
  );

  if (response.status === 401 || response.status === 403) {
    throw new Error(STUDENT_ACCESS_REQUIRED);
  }

  if (!response.ok) {
    throw new Error("Failed to load release");
  }

  return (await response.json()) as {
    release: ReleaseState | null;
    storageMode?: StorageMode;
  };
}

async function loadAttempt(
  studentCode: string,
  subjectCode: SubjectCode,
  assessmentId: string
) {
  const response = await fetch(
    `/api/intervention/attempt?studentCode=${encodeURIComponent(studentCode)}&assessmentId=${encodeURIComponent(assessmentId)}&subjectCode=${encodeURIComponent(subjectCode)}`,
    { cache: "no-store" }
  );

  if (response.status === 401 || response.status === 403) {
    throw new Error(STUDENT_ACCESS_REQUIRED);
  }

  if (!response.ok) {
    throw new Error("Failed to load attempt");
  }

  return (await response.json()) as {
    attempt: AttemptState | null;
    storageMode?: StorageMode;
  };
}

async function saveAttempt(attempt: AttemptState) {
  const idempotencyKey = `${attempt.assessmentId}:${attempt.studentCode}:${attempt.updatedAt}`;
  const response = await fetch("/api/intervention/attempt", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(attempt),
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error(STUDENT_ACCESS_REQUIRED);
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      elapsedSeconds?: number;
      minSeconds?: number;
      coveragePercent?: number;
      minCoveragePercent?: number;
    };
    if (data.error === "attempt_integrity_blocked") {
      const reasons = [
        typeof data.elapsedSeconds === "number" && typeof data.minSeconds === "number"
          ? `keep the attempt open for at least ${data.minSeconds} seconds`
          : "",
        typeof data.coveragePercent === "number" &&
        typeof data.minCoveragePercent === "number"
          ? `answer at least ${data.minCoveragePercent}% of the gate`
          : "",
      ].filter(Boolean);
      throw new Error(
        reasons.length
          ? `attempt_integrity_blocked:${reasons.join(" and ")}`
          : "attempt_integrity_blocked"
      );
    }
    throw new Error(data.error ?? "Failed to save attempt");
  }

  return (await response.json()) as {
    attempt: AttemptState;
    storageMode?: StorageMode;
  };
}

function getTimeLeft(attempt: AttemptState | null, durationMinutes: number) {
  if (!attempt || attempt.submittedAt) {
    return durationMinutes * 60;
  }

  return Math.max(0, Math.floor((attempt.endTime - getNow()) / 1000));
}

function ExamPageContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const subject = getSubjectDefinition(subjectCode);
  const assessments = subject.assessments;

  const [studentCode] = useState(() => readStoredCode());
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [examStarted, setExamStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(() => Boolean(readStoredCode()));
  const [syncError, setSyncError] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "synced" | "failed">("idle");
  const [storageMode, setStorageMode] = useState<StorageMode | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [manualSyncSuccess, setManualSyncSuccess] = useState(false);

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);

  const activeAssessmentId =
    release?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
  const activeAssessment =
    assessments.find((assessment) => assessment.id === activeAssessmentId) ??
    assessments[0];
  const questions = useMemo(() => activeAssessment.questions ?? [], [activeAssessment]);
  const releasedButNotBuilt = !activeAssessment.questions;

  useEffect(() => {
    if (!studentCode) {
      setLoading(false);
      setRelease(null);
      setAttempt(null);
      setExamStarted(false);
      setIsSubmitted(false);
      setTimeLeft(0);
      return;
    }

    let cancelled = false;

    async function hydrate() {
      setLoading(true);
      setSyncError("");

      try {
        const releaseData = await loadRelease(studentCode, subjectCode);
        const nextRelease = releaseData.release;
        const releasedAssessmentId =
          nextRelease?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
        const nextAssessment =
          assessments.find((assessment) => assessment.id === releasedAssessmentId) ??
          assessments[0];
        const attemptData = await loadAttempt(
          studentCode,
          subjectCode,
          nextAssessment.id
        );
        const savedAttempt = attemptData.attempt;

        if (cancelled) {
          return;
        }

        setRelease(nextRelease);
        setAttempt(savedAttempt);
        setExamStarted(Boolean(savedAttempt));
        setIsSubmitted(Boolean(savedAttempt?.submittedAt));
        setCurrentQuestionIndex(0);
        setTimeLeft(getTimeLeft(savedAttempt, nextAssessment.durationMinutes));
        setStorageMode(attemptData.storageMode ?? releaseData.storageMode ?? null);
        setLastSyncAt(Date.now());
      } catch (error) {
        if (!cancelled) {
          if (error instanceof Error && error.message === STUDENT_ACCESS_REQUIRED) {
            await recoverStudentAccessOrRedirect(
              subjectCode,
              `${pathname}${window.location.search}`,
              { reloadOnRecovery: true }
            );
            return;
          }
          const reason =
            error instanceof Error ? error.message : "unknown_exam_sync_error";
          setSyncError(
            reason === "Failed to load release"
              ? "Could not load released gate state. Refresh and retry."
              : reason === "Failed to load attempt"
                ? "Could not load saved attempt state for this gate."
                : "Could not load synced gate data."
          );
          setRelease(null);
          setAttempt(null);
          setExamStarted(false);
          setIsSubmitted(false);
          setTimeLeft(0);
          setStorageMode(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, [assessments, pathname, studentCode, subjectCode]);

  const persistAttempt = useCallback(async (nextAttempt: AttemptState) => {
    setSaveState("saving");
    try {
      const saved = await saveAttempt(nextAttempt);
      setStorageMode(saved.storageMode ?? null);
      setSyncError("");
      setSaveState("synced");
      setLastSyncAt(Date.now());
      return true;
    } catch (error) {
      if (error instanceof Error && error.message === STUDENT_ACCESS_REQUIRED) {
        const recovered = await recoverStudentAccessOrRedirect(
          subjectCode,
          `${pathname}${window.location.search}`
        );
        if (recovered) {
          setSyncError("Secure student access was restored. Retry the save while keeping this tab open.");
          setSaveState("failed");
        }
        return false;
      }
      setSyncError(
        error instanceof Error && error.message.startsWith("attempt_integrity_blocked")
          ? `Attempt not submitted yet: ${error.message.split(":")[1] ?? "slow down, answer enough evidence, then submit again"}. Mistakes are evidence for support, but empty or rushed submissions are held for lecturer review.`
          : "Sync failed while saving this attempt. Keep this tab open and retry on a stable connection."
      );
      setSaveState("failed");
      return false;
    }
  }, [pathname, subjectCode]);

  const retryResultSync = useCallback(async () => {
    if (!attempt) {
      return;
    }
    setManualSyncSuccess(false);
    const ok = await persistAttempt({ ...attempt, updatedAt: getNow() });
    if (ok) {
      setManualSyncSuccess(true);
      window.setTimeout(() => setManualSyncSuccess(false), 3500);
    }
  }, [attempt, persistAttempt]);

  const handleSubmit = useCallback(() => {
    if (!attempt || releasedButNotBuilt) {
      return;
    }
    const scored = scoreAttempt(activeAssessment, attempt);

    const completedAttempt: AttemptState = {
      ...attempt,
      submittedAt: getNow(),
      score: scored.score,
      total: scored.total,
      leakCounts: scored.leakCounts,
      result: scored.result,
      updatedAt: getNow(),
    };

    setAttempt(completedAttempt);
    setIsSubmitted(true);
    setTimeLeft(0);
    void persistAttempt(completedAttempt);
  }, [activeAssessment, attempt, persistAttempt, releasedButNotBuilt]);

  useEffect(() => {
    if (!examStarted || !attempt || isSubmitted || releasedButNotBuilt) {
      return;
    }

    if (timeLeft <= 0) {
      const submitTimer = window.setTimeout(() => {
        handleSubmit();
      }, 0);

      return () => window.clearTimeout(submitTimer);
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [attempt, examStarted, handleSubmit, isSubmitted, releasedButNotBuilt, timeLeft]);

  useEffect(() => {
    if (!examStarted || isSubmitted) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key === "Enter") {
        event.preventDefault();
        if (currentQuestionIndex === questions.length - 1) {
          handleSubmit();
        } else {
          setCurrentQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1));
        }
        return;
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        setCurrentQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1));
      }

      if (event.key.toLowerCase() === "p") {
        event.preventDefault();
        setCurrentQuestionIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentQuestionIndex, examStarted, handleSubmit, isSubmitted, questions.length]);

  const studentName = readStoredStudentName();
  const allocatedNumber = readStoredAllocatedNumber();

  const startExam = () => {
    if (!studentCode || releasedButNotBuilt) {
      return;
    }

    const startedAt = getNow();
    const nextAttempt: AttemptState = {
      subjectCode,
      assessmentId: activeAssessment.id,
      studentCode,
      startedAt,
      endTime: startedAt + activeAssessment.durationMinutes * 60 * 1000,
      answers: {},
      updatedAt: startedAt,
    };

    setAttempt(nextAttempt);
    setExamStarted(true);
    setIsSubmitted(false);
    setTimeLeft(activeAssessment.durationMinutes * 60);
    void persistAttempt(nextAttempt);
  };

  const handleAnswerChange = (questionId: string, optionIndex: number) => {
    if (!attempt || isSubmitted) {
      return;
    }

    const updatedAt = getNow();
    const nextAttempt: AttemptState = {
      ...attempt,
      answers: {
        ...attempt.answers,
        [questionId]: optionIndex,
      },
      updatedAt,
    };

    setAttempt(nextAttempt);
    void persistAttempt(nextAttempt);
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const scrollToId = (id: string) => {
    if (typeof document === "undefined") {
      return;
    }
    const target = document.getElementById(id);
    if (!target) {
      return;
    }
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!studentCode) {
    return (
      <div className="mx-auto mt-12 max-w-4xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-6">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
        </div>
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-amber-600">
          Student Access Required
        </p>
        <h1 className="mb-6 text-3xl font-bold text-slate-900 dark:text-white">
          Lock the correct student before opening this gate
        </h1>
        <p className="mb-8 text-slate-600 dark:text-slate-400">
          Use Student Access to choose the learner or register the learner name,
          surname, and allocated number. That identity is then stored for this device.
        </p>
        <Link
          href={{ pathname: "/students", query: { subject: subjectCode } }}
          className="inline-flex rounded-lg bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700"
        >
          Open Student Access
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto mt-12 max-w-4xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-6">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
        </div>
        <LearnerProgressRibbon
          items={[
            { label: "Profile locked", state: "completed" },
            { label: "Active gate", state: "active" },
            { label: "Recovery", state: "pending" },
            { label: "Next release", state: "pending" },
          ]}
        />
        <div className="mb-4 text-sm text-slate-500">
          Student: <span className="font-semibold text-slate-800 dark:text-slate-200">
            {studentName || studentCode}
          </span>
          {allocatedNumber ? <span className="ml-2">Allocated number: {allocatedNumber}</span> : null}
        </div>
        <div className="text-slate-500">Loading released gate...</div>
      </div>
    );
  }

  if (isSubmitted) {
    const sortedLeaks = Object.entries(attempt?.leakCounts ?? {}).sort(
      (a, b) => b[1] - a[1]
    );
    const score = attempt?.score ?? 0;
    const total = attempt?.total ?? questions.length;
    const percent =
      attempt?.result?.percent ??
      (total > 0 ? Math.round((score / total) * 100) : 0);
    const shouldOpenRecoveryFirst = sortedLeaks.length > 0 && percent < 85;
    const readinessLabel = getReadinessLabel(
      attempt?.result?.readinessBand ?? "critical"
    );
    const readinessGuidance = getReadinessPlainLanguage(
      attempt?.result?.readinessBand ?? "critical"
    );
    const deductions = attempt?.result?.deductions ?? [];
    const hasDeductions = deductions.length > 0;
    const incorrectQuestions = questions
      .map((question, index) => ({
        question,
        index,
        selectedIndex: attempt?.answers[question.id],
      }))
      .filter(
        (item) =>
          typeof item.selectedIndex === "number" &&
          item.selectedIndex !== item.question.correctIndex
      );

    return (
      <div className="mx-auto mt-6 max-w-5xl p-4 sm:p-8">
        <div className="mb-6">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
        </div>
        <LearnerProgressRibbon
          items={[
            { label: "Profile locked", state: "completed" },
            { label: "Active gate", state: "completed" },
            { label: "Recovery", state: sortedLeaks.length > 0 ? "active" : "pending" },
            { label: "Next release", state: "pending" },
          ]}
        />
        <div className="mb-4 text-sm text-slate-500">
          Student: <span className="font-semibold text-slate-800 dark:text-slate-200">
            {studentName || studentCode}
          </span>
          {allocatedNumber ? <span className="ml-2">Allocated number: {allocatedNumber}</span> : null}
        </div>
        {syncError ? (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-950/20 px-4 py-3 text-sm text-red-200">
            <div className="font-bold text-red-100">
              Result not synced yet. Stay on this page.
            </div>
            <p className="mt-1">{syncError}</p>
            <button
              type="button"
              onClick={() => void retryResultSync()}
              disabled={saveState === "saving"}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saveState === "saving" ? "Syncing result..." : "Retry Sync Result"}
            </button>
          </div>
        ) : null}
        {manualSyncSuccess ? (
          <div className="mb-4 rounded-xl border border-emerald-500/40 bg-emerald-950/20 px-4 py-3 text-sm font-bold text-emerald-200">
            Result synced successfully.
          </div>
        ) : null}
        {storageMode === "memory" ? (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            Temporary storage mode is active. Durable managed backend storage is
            not configured yet.
          </div>
        ) : null}
        <MobilePriorityPanel
          eyebrow="Mobile Priority"
          title={`${percent}% • ${readinessLabel}`}
          summary={`This gate is finished. ${readinessGuidance} Read the leak report first, then move straight into recovery instead of rescanning the full result page.`}
          chips={
            sortedLeaks.length > 0
              ? sortedLeaks.slice(0, 3).map(([leak]) => leak.replaceAll("_", " "))
              : [activeAssessment.code, "Gate complete"]
          }
          primaryLink={
            shouldOpenRecoveryFirst
              ? { label: "Open Recovery", href: `/practice?subject=${subjectCode}` }
              : { label: "Open Dashboard", href: `/dashboard?subject=${subjectCode}` }
          }
          secondaryLink={
            shouldOpenRecoveryFirst
              ? { label: "Open Dashboard", href: `/dashboard?subject=${subjectCode}` }
              : { label: "Open Active Gate", href: `/exam?subject=${subjectCode}` }
          }
          jumpLinks={[
            { label: "Leak Zones", onClick: () => scrollToId("exam-leaks") },
            { label: "Next Focus", onClick: () => scrollToId("exam-focus") },
            { label: "Rubric", onClick: () => scrollToId("exam-rubric") },
          ]}
        />
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-amber-600">
                Locked Result Saved
              </p>
              <h2 className="mb-4 text-3xl font-bold text-slate-900 dark:text-white">
                {activeAssessment.code}: {activeAssessment.title}
              </h2>
              <p className="max-w-2xl text-lg text-slate-600 dark:text-slate-400">
                This gate is closed. The result is saved to the server and the
                timing cannot be restarted. Use the leak report to decide the
                next class intervention.
              </p>
            </div>
            <div className="min-w-56 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="mb-2 text-sm text-slate-500">Score</div>
              <div className="text-5xl font-black text-slate-900 dark:text-white">
                {percent}%
              </div>
              <div className="mt-2 text-sm text-slate-500">
                {score} of {total} weighted marks
              </div>
              <div className="mt-2 text-sm font-semibold text-amber-600">
                {readinessLabel}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                {readinessGuidance}
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div id="exam-leaks" className="rounded-2xl border border-slate-200 p-6 dark:border-zinc-800">
              <h3 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
                Dominant Leak Zones
              </h3>
              <div className="space-y-3">
                {sortedLeaks.length > 0 ? (
                  sortedLeaks.map(([leak, count]) => (
                    <div
                      key={leak}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-zinc-950"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {leak.replaceAll("_", " ")}
                      </span>
                      <span className="text-sm font-bold text-red-600">
                        {count} miss{count === 1 ? "" : "es"}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-600 dark:text-slate-400">
                    No leak zones were triggered in this gate.
                  </p>
                )}
              </div>
              {incorrectQuestions.length > 0 ? (
                <div className="mt-6 space-y-4">
                  <div className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
                    Incorrect Question Review
                  </div>
                  {incorrectQuestions.map(({ question, index, selectedIndex }) => {
                    const selectedAnswer =
                      typeof selectedIndex === "number"
                        ? question.options[selectedIndex]
                        : "No answer selected";
                    const correctAnswer = question.options[question.correctIndex];
                    const incorrectOptions = question.options.filter(
                      (_, optionIndex) => optionIndex !== question.correctIndex
                    );

                    return (
                      <div
                        key={question.id}
                        className="rounded-xl border border-amber-500/20 bg-slate-50 px-4 py-4 text-sm dark:bg-zinc-950"
                      >
                        <div className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">
                          Question {index + 1} - {question.leak.replaceAll("_", " ")}
                        </div>
                        <p className="mt-2 font-semibold text-slate-900 dark:text-white">
                          {question.prompt}
                        </p>
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          <div>
                            <div className="text-xs font-bold uppercase tracking-[0.12em] text-red-500">
                              Student Answer
                            </div>
                            <p className="mt-1 text-slate-600 dark:text-slate-300">
                              {selectedAnswer}
                            </p>
                          </div>
                          <div>
                            <div className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-600">
                              Correct Answer
                            </div>
                            <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                              {correctAnswer}
                            </p>
                          </div>
                        </div>
                        <p className="mt-3 text-slate-600 dark:text-slate-300">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            Why correct:
                          </span>{" "}
                          {question.rationale}
                        </p>
                        <p className="mt-2 text-slate-600 dark:text-slate-300">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            Why the other options are incorrect:
                          </span>{" "}
                          {incorrectOptions.join("; ")} do not match the command,
                          tab, method, or concept being tested by this question.
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div id="exam-rubric" className="rounded-2xl border border-slate-200 p-6 dark:border-zinc-800">
              <h3 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
                Rubric Breakdown
              </h3>
              <div className="space-y-3">
                {(attempt?.result?.rubricScores ?? []).map((item) => {
                  const itemPercent =
                    item.available > 0
                      ? Math.round((item.earned / item.available) * 100)
                      : 0;

                  return (
                    <div
                      key={item.code}
                      className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-zinc-950"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {item.title}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.earned}/{item.available} ({itemPercent}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {hasDeductions ? (
              <ExpandableSection
                title="Applied Deductions"
                description="This is a deeper result layer. Open it when you need the exact penalties that pulled the score down."
              >
                <div className="space-y-3">
                  {deductions.map((item) => (
                    <div
                      key={item.code}
                      className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-zinc-950"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {item.label}
                        </span>
                        <span className="text-sm font-bold text-red-600">
                          -{item.points}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{item.reason}</p>
                    </div>
                  ))}
                </div>
              </ExpandableSection>
            ) : null}

            <div
              id="exam-focus"
              className={`rounded-2xl border border-slate-200 p-6 dark:border-zinc-800 ${
                hasDeductions ? "" : "lg:col-span-2"
              }`}
            >
              <h3 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
                Forced Next Focus
              </h3>
              <div className="space-y-3">
                {(attempt?.result?.recommendedFocus ?? []).length > 0 ? (
                  attempt?.result?.recommendedFocus.map((leak) => (
                    <div
                      key={leak}
                      className="rounded-xl bg-slate-50 px-4 py-3 dark:bg-zinc-950"
                    >
                      <div className="font-medium text-slate-700 dark:text-slate-300">
                        {interventionLeakGuidance[leak]?.title ??
                          leak.replaceAll("_", " ")}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {interventionLeakGuidance[leak]?.action ??
                          "Lecturer review must define the next remediation block for this leak."}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-600 dark:text-slate-400">
                    Student may progress only after lecturer review confirms stable
                    control.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            {syncError ? (
              <button
                type="button"
                onClick={() => void retryResultSync()}
                disabled={saveState === "saving"}
                className="rounded-lg bg-red-600 px-6 py-3 text-center font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saveState === "saving" ? "Syncing result..." : "Sync Result Before Leaving"}
              </button>
            ) : (
              <>
                <Link
                  href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
                  className="rounded-lg bg-blue-600 px-6 py-3 text-center text-white hover:bg-blue-700"
                >
                  View Intervention Dashboard
                </Link>
                <Link
                  href={{ pathname: "/", query: { subject: subjectCode } }}
                  className="rounded-lg border border-slate-300 px-6 py-3 text-center text-slate-900 hover:bg-slate-50 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-800"
                >
                  Return Home
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (releasedButNotBuilt) {
    return (
      <div className="mx-auto mt-12 max-w-4xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-6">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
        </div>
        <LearnerProgressRibbon
          items={[
            { label: "Profile locked", state: "completed" },
            { label: "Active gate", state: "active" },
            { label: "Recovery", state: "pending" },
            { label: "Next release", state: "pending" },
          ]}
        />
        <div className="mb-4 text-sm text-slate-500">
          Student: <span className="font-semibold text-slate-800 dark:text-slate-200">
            {studentName || studentCode}
          </span>
          {allocatedNumber ? <span className="ml-2">Allocated number: {allocatedNumber}</span> : null}
        </div>
        {syncError ? <div className="mb-4 text-red-600">{syncError}</div> : null}
        {storageMode === "memory" ? (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            Temporary storage mode is active. Durable managed backend storage is
            not configured yet.
          </div>
        ) : null}
        <MobilePriorityPanel
          eyebrow="Mobile Priority"
          title={`Gate Not Built • ${activeAssessment.code}`}
          summary="Do not keep scrolling here. This released gate exists in control state but does not yet have a live build, so the student should stop and wait for lecturer correction."
          chips={[activeAssessment.code, "Release blocked"]}
          primaryLink={{ label: "Back To Dashboard", href: `/dashboard?subject=${subjectCode}` }}
          secondaryLink={{ label: "Go Home", href: `/?subject=${subjectCode}` }}
        />
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-amber-600">
          Lecturer Release Active
        </p>
        <h1 className="mb-6 text-3xl font-bold text-slate-900 dark:text-white">
          {activeAssessment.code}: {activeAssessment.title}
        </h1>
        <p className="mb-6 text-slate-600 dark:text-slate-400">
          This gate has been released in the control panel, but the live
          assessment build is not yet loaded into the app. Students should not
          receive the next link until this build exists.
        </p>
        {activeAssessment.applicationLabel || activeAssessment.examScopeLabel ? (
          <div className="mb-6 flex flex-wrap gap-2">
            {activeAssessment.applicationLabel ? (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-slate-700 dark:bg-zinc-950 dark:text-slate-300">
                {activeAssessment.applicationLabel}
              </span>
            ) : null}
            {activeAssessment.examScopeLabel ? (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                {activeAssessment.examScopeLabel}
              </span>
            ) : null}
            {activeAssessment.mode ? (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                {activeAssessment.mode}
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
          Current release is ahead of implementation. Build this gate before
          using it in class.
        </div>
        <div className="mt-6">
          <SupportDetailPanel
            title="Support and Lecturer Rationale"
            description="This release is ahead of implementation. These source links exist for lecturer justification and remediation planning, not as the primary student task."
          >
            <AssetCollection
              title="Released Gate Source Pack"
              description={activeAssessment.sourceRationale}
              assetIds={activeAssessment.sourceAssetIds ?? []}
              emptyMessage="This released gate still needs a mapped source pack."
            />
          </SupportDetailPanel>
        </div>
      </div>
    );
  }

  if (!examStarted) {
    return (
      <div className="mx-auto mt-12 max-w-4xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-6">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
        </div>
        <LearnerProgressRibbon
          items={[
            { label: "Profile locked", state: "completed" },
            { label: "Active gate", state: "active" },
            { label: "Recovery", state: "pending" },
            { label: "Next release", state: "pending" },
          ]}
        />
        <div className="mb-4 text-sm text-slate-500">
          Synced student code:{" "}
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {studentCode}
          </span>
        </div>
        {syncError ? <div className="mb-4 text-red-600">{syncError}</div> : null}
        {storageMode === "memory" ? (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            Temporary storage mode is active. Durable managed backend storage is
            not configured yet.
          </div>
        ) : null}
        <MobilePriorityPanel
          eyebrow="Mobile Priority"
          title={`Ready To Start • ${activeAssessment.code}`}
          summary="Start the gate only when you are ready to stay in the timed flow. If you still need help, jump to the source or recovery packs first."
          chips={[`${activeAssessment.durationMinutes} min`, activeAssessment.code, activeAssessment.title]}
          primaryLink={{ label: "Start Locked Gate", onClick: startExam }}
          secondaryLink={{ label: "Recovery Pack", onClick: () => scrollToId("exam-prestart-recovery") }}
          jumpLinks={[
            { label: "Gate Focus", onClick: () => scrollToId("exam-prestart-focus") },
            { label: "Source Pack", onClick: () => scrollToId("exam-prestart-assets") },
            { label: "Recovery Pack", onClick: () => scrollToId("exam-prestart-recovery") },
          ]}
        />
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-amber-600">
          {subject.title} Release
        </p>
        <h1 className="mb-6 text-3xl font-bold text-slate-900 dark:text-white">
          {activeAssessment.code}: {activeAssessment.title}
        </h1>
        <div id="exam-prestart-focus" className="mb-8 space-y-4 text-slate-700 dark:text-slate-300">
          <p>
            <strong>Duration:</strong> {activeAssessment.durationMinutes} minutes
          </p>
          <p>
            <strong>Reading and instruction control:</strong>{" "}
            {activeAssessment.readingWindowMinutes} minutes included inside the
            timer
          </p>
          <p>
            <strong>Focus:</strong> {activeAssessment.target}
          </p>
          <p>
            <strong>Online gate size:</strong> {questions.length} questions
            {activeAssessment.totalMarks
              ? ` on a ${activeAssessment.totalMarks}-mark readiness scale`
              : ""}. This count is not the full source pack size.
          </p>
          <p className="font-semibold text-red-600 dark:text-red-400">
            This is a locked intervention gate. Once started, the timer does not
            restart on refresh, home use, or device pause. Only the released gate
            is available.
          </p>
        </div>

        {activeAssessment.applicationLabel || activeAssessment.examScopeLabel || activeAssessment.mode ? (
          <div className="mb-8 flex flex-wrap gap-2">
            {activeAssessment.applicationLabel ? (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-slate-700 dark:bg-zinc-950 dark:text-slate-300">
                {activeAssessment.applicationLabel}
              </span>
            ) : null}
            {activeAssessment.examScopeLabel ? (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                {activeAssessment.examScopeLabel}
              </span>
            ) : null}
            {activeAssessment.mode ? (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                {activeAssessment.mode}
              </span>
            ) : null}
          </div>
        ) : null}

        <ExpandableSection
          title="Optional Briefing Details"
          description="These are secondary details. Keep them collapsed unless you need extra context before starting."
        >
          <div className="mb-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-5 dark:border-zinc-800">
              <h2 className="mb-3 font-bold text-slate-900 dark:text-white">
                Rubric Focus
              </h2>
              <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                {activeAssessment.rubricFocus.map((item) => (
                  <li key={item}>- {item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-slate-200 p-5 dark:border-zinc-800">
              <h2 className="mb-3 font-bold text-slate-900 dark:text-white">
                Non-Negotiables
              </h2>
              <ul className="space-y-2 text-slate-600 dark:text-slate-400">
                <li>- Only this released gate is open.</li>
                <li>- Submission happens at timeout if not done manually.</li>
                <li>- Result is saved and synced by student code.</li>
              </ul>
            </div>
          </div>
        </ExpandableSection>

        {activeAssessment.examLens || activeAssessment.descriptors?.length || activeAssessment.progressionSteps?.length ? (
          <div className="mb-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-5 dark:border-zinc-800">
              <h2 className="mb-3 font-bold text-slate-900 dark:text-white">
                Exam Lens
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {activeAssessment.examLens ??
                  "This gate isolates one application so the student can build independent control before full integration."}
              </p>
              {activeAssessment.studyGuideReference?.length ? (
                <div className="mt-4 text-xs text-slate-500">
                  Guide reference: {activeAssessment.studyGuideReference.join("; ")}
                </div>
              ) : null}
            </div>
            <div className="rounded-xl border border-slate-200 p-5 dark:border-zinc-800">
              <h2 className="mb-3 font-bold text-slate-900 dark:text-white">
                Progressive Build
              </h2>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                {(activeAssessment.progressionSteps ?? activeAssessment.descriptors ?? []).map(
                  (item) => (
                    <li key={item}>- {item}</li>
                  )
                )}
              </ul>
            </div>
          </div>
        ) : null}

        <div id="exam-prestart-assets" className="mb-8">
          <ExpandableSection
            title="Need Help Before Start?"
            description={`Only use this if you are unsure about ${activeAssessment.code}: ${activeAssessment.title}. It is short support for this gate, not an archive.`}
          >
            <div id="exam-prestart-recovery" className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/10 p-5">
                <div className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
                  This Gate Checks
                </div>
                <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                  {activeAssessment.title}
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {activeAssessment.target}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-5 dark:border-zinc-800">
                <div className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
                  Quick Self-Check
                </div>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {(activeAssessment.rubricFocus.length
                    ? activeAssessment.rubricFocus.slice(0, 3)
                    : [
                        "Read the question first.",
                        "Choose the best answer for this gate only.",
                        "Start only when you can stay in the timed flow.",
                      ]
                  ).map((item) => (
                    <li key={item}>- {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </ExpandableSection>
        </div>

        <button
          id="active-gate-start"
          onClick={startExam}
          className="w-full rounded-lg bg-amber-600 py-4 text-lg font-bold text-white transition-colors hover:bg-amber-700"
        >
          Start Locked Gate
        </button>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex] as InterventionQuestion;
  const selectedAnswer = attempt?.answers[currentQuestion.id];
  const progress = attempt ? Object.keys(attempt.answers).length : 0;
  const questionProgressPercent = Math.round(
    ((currentQuestionIndex + 1) / Math.max(questions.length, 1)) * 100
  );
  const answeredProgressPercent = Math.round(
    (progress / Math.max(questions.length, 1)) * 100
  );

  return (
    <div className="mx-auto mt-6 max-w-4xl p-4 pb-28 sm:p-8 sm:pb-8">
      <div className="hidden">
        {(studentName || studentCode || "Student")} · {subjectCode.toUpperCase()} ·{" "}
        {allocatedNumber || "No access number"}
      </div>
      <div className="mb-6">
        <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
      </div>
      <LearnerProgressRibbon
        items={[
          { label: "Profile locked", state: "completed" },
          { label: "Active gate", state: isSubmitted ? "completed" : "active" },
          { label: "Recovery", state: "pending" },
          { label: "Next release", state: "pending" },
        ]}
      />
      <div className="mb-6 flex flex-col gap-2 rounded-xl border border-amber-500/20 bg-black/20 px-4 py-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <div>
          Student:{" "}
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {studentName || studentCode}
          </span>
          {allocatedNumber ? <span className="ml-2">Allocated number: {allocatedNumber}</span> : null}
        </div>
        {syncError ? (
          <div className="flex items-center gap-3 text-red-600">
            <span>{syncError}</span>
            {attempt ? (
              <button
                type="button"
                onClick={() => void persistAttempt({ ...attempt, updatedAt: Date.now() })}
                className="rounded-lg border border-red-300 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/40"
              >
                Retry Sync
              </button>
            ) : null}
          </div>
        ) : (
          <div>
            {saveState === "saving"
              ? "Saving draft..."
              : saveState === "synced"
                ? "Draft synced"
                : "Server sync active"}
          </div>
        )}
      </div>
      {lastSyncAt ? (
        <div className="mb-6 text-xs font-medium text-slate-500">
          Last synced {new Date(lastSyncAt).toLocaleTimeString()} - Shortcuts: N next, P previous, Ctrl+Enter continue/submit
        </div>
      ) : null}
      {storageMode === "memory" ? (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
          Temporary storage mode is active. Durable managed backend storage is not
          configured yet.
        </div>
      ) : null}
      <MobilePriorityPanel
        eyebrow="Mobile Priority"
        title={`${activeAssessment.code} • Q${currentQuestionIndex + 1}/${questions.length}`}
        summary="Answer the current question first. Do not scroll the full page looking for context unless you are moving to the next or previous question."
        chips={[
          `${progress} answered`,
          timeLeft < 300 ? "Less than 5 minutes" : formatTime(timeLeft),
          currentQuestion.leak.replaceAll("_", " "),
        ]}
        primaryLink={{
          label:
            currentQuestionIndex === questions.length - 1
              ? "Submit Gate"
              : "Jump To Question",
          onClick:
            currentQuestionIndex === questions.length - 1
              ? handleSubmit
              : () => scrollToId("exam-question"),
        }}
        secondaryLink={{ label: "Jump To Controls", onClick: () => scrollToId("exam-controls") }}
        jumpLinks={[
          { label: "Timer", onClick: () => scrollToId("exam-status") },
          { label: "Question", onClick: () => scrollToId("exam-question") },
          { label: "Controls", onClick: () => scrollToId("exam-controls") },
        ]}
      />
      <div id="exam-status" className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-amber-500/40 bg-amber-950/20 p-5 shadow-[0_0_0_1px_rgba(246,195,95,0.08)]">
        <div>
          <div className="mb-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            Current Focus
          </div>
          <div className="text-lg font-semibold text-slate-900 dark:text-white">
            {activeAssessment.code} • Question {currentQuestionIndex + 1} of {questions.length}
          </div>
          <div className="text-sm text-slate-500">
            {progress} answered • lock triggers on timeout
          </div>
        </div>
        <div
          className={`font-mono text-xl font-bold ${
            timeLeft < 300 ? "animate-pulse text-red-600" : "text-slate-900 dark:text-white"
          }`}
        >
          {formatTime(timeLeft)}
        </div>
      </div>

      <div className="mb-8 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
          <span>Gate Progress</span>
          <span>
            {questionProgressPercent}% viewed - {answeredProgressPercent}% answered
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
          <div
            className="h-full rounded-full bg-amber-500 transition-all"
            style={{ width: `${questionProgressPercent}%` }}
            aria-hidden="true"
          />
        </div>
      </div>

      <div id="exam-question" className="mb-8 rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <span className="mb-4 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800 dark:bg-amber-900 dark:text-amber-200">
          {currentQuestion.leak.replaceAll("_", " ")}
        </span>
        <h2 className="mb-6 text-2xl font-medium leading-relaxed text-slate-900 dark:text-white">
          {currentQuestion.prompt}
        </h2>

        <div className="space-y-3">
          {currentQuestion.options.map((option, index) => {
            const isSelected = selectedAnswer === index;
            return (
              <button
                key={option}
                type="button"
                onClick={() => handleAnswerChange(currentQuestion.id, index)}
                className={`w-full rounded-xl border px-4 py-4 text-left transition-colors ${
                  isSelected
                    ? "border-amber-500 bg-amber-50 dark:border-amber-400 dark:bg-amber-950/30"
                    : "border-slate-200 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-950"
                }`}
              >
                <span className="font-semibold text-slate-900 dark:text-white">
                  {String.fromCharCode(65 + index)}.
                </span>{" "}
                <span className="text-slate-700 dark:text-slate-300">{option}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div id="exam-controls" className="flex justify-between gap-4">
        <button
          onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentQuestionIndex === 0}
          className="rounded-lg bg-slate-200 px-6 py-3 text-slate-900 transition-colors hover:bg-slate-300 disabled:opacity-50 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
        >
          Previous
        </button>

        {currentQuestionIndex === questions.length - 1 ? (
          <button
            onClick={handleSubmit}
            className="rounded-lg bg-green-600 px-8 py-3 font-bold text-white shadow-md transition-colors hover:bg-green-700"
          >
            Lock and Submit Gate
          </button>
        ) : (
          <button
            onClick={() =>
              setCurrentQuestionIndex((prev) =>
                Math.min(questions.length - 1, prev + 1)
              )
            }
            className="rounded-lg bg-blue-600 px-6 py-3 text-white transition-colors hover:bg-blue-700"
          >
            Next
          </button>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-12px_30px_rgba(15,23,42,0.12)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 lg:hidden">
        <div className="mx-auto flex max-w-4xl items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentQuestionIndex === 0}
            className="min-w-20 rounded-xl border border-slate-300 px-3 py-3 text-sm font-semibold text-slate-800 disabled:opacity-40 dark:border-zinc-700 dark:text-slate-100"
          >
            Prev
          </button>
          <div className="rounded-xl bg-slate-950 px-3 py-3 text-center text-xs font-bold uppercase tracking-[0.16em] text-white">
            {timeLeft < 300 ? "Time low" : "Timer"} {formatTime(timeLeft)}
          </div>
          {currentQuestionIndex === questions.length - 1 ? (
            <button
              type="button"
              onClick={handleSubmit}
              className="flex-1 rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white shadow-md"
            >
              Submit Gate
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setCurrentQuestionIndex((prev) =>
                  Math.min(questions.length - 1, prev + 1)
                )
              }
              className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-md"
            >
              Next Question
            </button>
          )}
        </div>
      </div>
      <StudentHelpFab subjectCode={subjectCode} className="bottom-20 lg:bottom-4" />
    </div>
  );
}

export default function ExamPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading exam...</div>}>
      <ExamPageContent />
    </Suspense>
  );
}
