"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import MobilePriorityPanel from "@/components/MobilePriorityPanel";
import StudentHelpFab from "@/components/StudentHelpFab";
import SubjectSwitcher from "@/components/SubjectSwitcher";
import LearnerProgressRibbon from "@/components/LearnerProgressRibbon";
import {
  getDefaultAssessmentId,
  getSubjectDefinition,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import type { AttemptState, LeakCode, SubjectCode } from "@/lib/interventionAttempt";
import {
  evaluateRemediationAnswer,
  getRemediationQuestions,
} from "@/lib/remediationPractice";
import {
  readStoredStudentCode,
  readStoredSubjectCode,
  recoverStudentAccessOrRedirect,
  writeStoredSubjectCode,
} from "@/lib/studentSession";
import { trackStudentEvent } from "@/lib/studentEventClient";

type ReleaseState = {
  subjectCode: SubjectCode;
  studentCode: string;
  releasedAssessmentId: string;
  updatedAt: number;
};

type StorageMode = "file" | "memory";
type SupportAssignment = {
  studentCode: string;
  subjectCode: SubjectCode;
  assessmentId: string;
  assetIds: string[];
  note?: string;
  assignedAt: number;
  updatedAt: number;
};
const STUDENT_ACCESS_REQUIRED = "student_access_required";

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

async function loadSupportAssignments(
  subjectCode: SubjectCode,
  assessmentId: string
) {
  const response = await fetch(
    `/api/intervention/support?subjectCode=${encodeURIComponent(subjectCode)}&assessmentId=${encodeURIComponent(assessmentId)}`,
    { cache: "no-store" }
  );

  if (response.status === 401 || response.status === 403) {
    return { assignments: [] as SupportAssignment[] };
  }

  if (!response.ok) {
    throw new Error("Failed to load support assignments");
  }

  return (await response.json()) as {
    assignments: SupportAssignment[];
  };
}

function PracticePageContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const subject = getSubjectDefinition(subjectCode);
  const studentCode = readStoredStudentCode();
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [supportAssignment, setSupportAssignment] = useState<SupportAssignment | null>(
    null
  );
  const [loading, setLoading] = useState(Boolean(studentCode));
  const [syncError, setSyncError] = useState("");
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackResult, setFeedbackResult] = useState<"strong" | "partial" | "weak" | null>(null);
  const [showContextDetails, setShowContextDetails] = useState(false);
  const [showSupportDetails, setShowSupportDetails] = useState(false);
  const [screenshotChecklist, setScreenshotChecklist] = useState({
    setup: false,
    correction: false,
    final: false,
  });
  const [completedVerdicts, setCompletedVerdicts] = useState<
    Record<string, "strong" | "partial" | "weak">
  >({});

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

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);

  useEffect(() => {
    if (!studentCode) {
      setLoading(false);
      setRelease(null);
      setAttempt(null);
      setSupportAssignment(null);
      return;
    }

    let cancelled = false;

    async function hydrate() {
      setLoading(true);
      setSyncError("");

      try {
        const releaseData = await loadRelease(studentCode, subjectCode);
        const activeAssessmentId =
          releaseData.release?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
        const [attemptData, supportData] = await Promise.all([
          loadAttempt(studentCode, subjectCode, activeAssessmentId),
          loadSupportAssignments(subjectCode, activeAssessmentId),
        ]);

        if (cancelled) {
          return;
        }

        setRelease(releaseData.release);
        setAttempt(attemptData.attempt);
        setSupportAssignment(supportData.assignments[0] ?? null);
        setLastSyncAt(Date.now());

        void trackStudentEvent({
          eventName: "recovery_opened",
          subjectCode,
          assessmentId: activeAssessmentId,
          metadata: {
            topLeakCount: Object.keys(attemptData.attempt?.leakCounts ?? {}).length,
            assignedSupportAssetCount:
              (supportData.assignments[0]?.assetIds.length ?? 0),
          },
        });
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
            error instanceof Error ? error.message : "unknown_recovery_sync_error";
          setSyncError(
            reason === "Failed to load release"
              ? "Could not load release context for recovery."
              : reason === "Failed to load attempt"
                ? "Could not load gate result needed for targeted recovery."
                : reason === "Failed to load support assignments"
                  ? "Could not load lecturer support assignments right now."
                  : "Could not load recovery context from the active gate."
          );
          setRelease(null);
          setAttempt(null);
          setSupportAssignment(null);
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
  }, [pathname, studentCode, subjectCode]);

  const activeAssessmentId =
    release?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
  const activeAssessment =
    subject.assessments.find((assessment) => assessment.id === activeAssessmentId) ??
    subject.assessments[0];
  const focusLeaks = useMemo(
    () =>
      Object.entries(attempt?.leakCounts ?? {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([leak]) => leak as LeakCode),
    [attempt]
  );
  const questions = useMemo(
    () =>
      getRemediationQuestions({
        subjectCode,
        focusLeaks,
        activeAssessment,
        limit: 6,
      }),
    [activeAssessment, focusLeaks, subjectCode]
  );

  useEffect(() => {
    setCurrentQuestionIndex(0);
    setAnswer("");
    setShowFeedback(false);
    setFeedbackResult(null);
    setScreenshotChecklist({ setup: false, correction: false, final: false });
    setCompletedVerdicts({});
  }, [subjectCode, activeAssessmentId]);

  if (!studentCode) {
    return (
      <div className="max-w-4xl mx-auto p-4 sm:p-8 mt-6">
        <div className="mb-8">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h1 className="mb-4 text-3xl font-bold text-slate-900 dark:text-white">
            Student lock required for targeted recovery
          </h1>
          <p className="mb-6 text-slate-600 dark:text-slate-400">
            Recovery now follows the active gate and the learner&apos;s saved leak profile. Lock the correct student first.
          </p>
          <Link
            href={{ pathname: "/students", query: { subject: subjectCode } }}
            className="inline-flex rounded-lg bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700"
          >
            Open Student Access
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-4 sm:p-8 mt-6 text-slate-500">
        Loading targeted recovery...
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const evaluation = showFeedback
    ? evaluateRemediationAnswer(currentQuestion, answer)
    : null;
  const focusLeakLabels =
    (focusLeaks.length
      ? focusLeaks
      : activeAssessment.questions?.slice(0, 3).map((item) => item.leak) ?? []
    ).map((leak) => leak.replaceAll("_", " "));
  const assignedSupportAssetCount = supportAssignment?.assetIds.length ?? 0;
  const supportNote = supportAssignment?.note?.trim() ?? "";
  const baseReadiness = attempt?.result?.percent ?? 0;
  const isCriticalRecovery = (attempt?.result?.readinessBand === "critical") || baseReadiness <= 40;
  const topCriticalLeak = focusLeaks[0] ?? null;
  const topLeakQuestionIds = topCriticalLeak
    ? questions.filter((question) => question.leak === topCriticalLeak).map((question) => question.id)
    : [];
  const topLeakStrongCovered = topLeakQuestionIds.length
    ? topLeakQuestionIds.some((id) => completedVerdicts[id] === "strong")
    : true;
  const screenshotsComplete =
    screenshotChecklist.setup && screenshotChecklist.correction && screenshotChecklist.final;
  const canCompleteCriticalPath = !isCriticalRecovery || (topLeakStrongCovered && screenshotsComplete);
  const isCurrentTopLeakQuestion = Boolean(topCriticalLeak && currentQuestion.leak === topCriticalLeak);
  const completedCount = Object.keys(completedVerdicts).length;
  const deepEndGateUnlocked = completedCount >= 1;
  const recoveryProgressPercent =
    questions.length > 0 ? Math.round((completedCount / questions.length) * 100) : 0;
  const gatePercent = attempt?.result?.percent ?? baseReadiness;
  const continuityMessage =
    gatePercent <= 40
      ? "Critical gate score detected. Complete strict recovery steps before next release."
      : gatePercent <= 60
        ? "Recovery should focus on top leaks before opening the next gate."
        : "Recovery is reinforcement-focused. Keep consistency before the next gate.";

  const checkAnswer = () => {
    const result = evaluateRemediationAnswer(currentQuestion, answer);
    const nextCompletedCount = Object.keys(completedVerdicts).length + 1;
    if (currentQuestionIndex === questions.length - 1) {
      const nextVerdictSummary = {
        strong: verdictSummary.strong + (result.verdict === "strong" ? 1 : 0),
        partial: verdictSummary.partial + (result.verdict === "partial" ? 1 : 0),
        weak: verdictSummary.weak + (result.verdict === "weak" ? 1 : 0),
      };

      if (!canCompleteCriticalPath) {
        setFeedbackResult(result.verdict);
        setShowFeedback(true);
        setCompletedVerdicts((current) => ({
          ...current,
          [currentQuestion.id]: result.verdict,
        }));
        return;
      }

      void trackStudentEvent({
        eventName: "recovery_completed",
        subjectCode,
        assessmentId: activeAssessmentId,
        metadata: {
          drillsCompleted: nextCompletedCount,
          strong: nextVerdictSummary.strong,
          partial: nextVerdictSummary.partial,
          weak: nextVerdictSummary.weak,
          criticalPathCompleted: canCompleteCriticalPath,
          screenshotChecklistComplete: screenshotsComplete,
        },
      });
    }

    setFeedbackResult(result.verdict);
    setShowFeedback(true);
    setCompletedVerdicts((current) => ({
      ...current,
      [currentQuestion.id]: result.verdict,
    }));
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setAnswer("");
      setShowFeedback(false);
      setFeedbackResult(null);
    }
  };
  const verdictSummary = Object.values(completedVerdicts).reduce(
    (summary, verdict) => {
      summary[verdict] += 1;
      return summary;
    },
    { strong: 0, partial: 0, weak: 0 }
  );
  const criticalChecklistItems = [
    {
      key: "topLeakStrong",
      label: "Top leak mastery reached",
      passed: topLeakStrongCovered,
    },
    {
      key: "screenshots",
      label: "Screenshot evidence completed",
      passed: screenshotsComplete,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-8 mt-6">
      <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200">
        {(studentCode || "Student")} · {subjectCode.toUpperCase()} · Recovery drills
      </div>
      <div className="mb-8">
        <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
      </div>
      <LearnerProgressRibbon
        items={[
          { label: "Profile locked", state: "completed" },
          { label: "Active gate", state: attempt?.submittedAt ? "completed" : "active" },
          { label: "Recovery", state: "active" },
          { label: "Next release", state: "pending" },
        ]}
      />
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
          {subject.title} Recovery
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Use this area only for directed remediation after a locked gate exposes a leak. This recovery set is now tied to the active gate and last saved leak pattern.
        </p>
      </div>

      {syncError ? <div className="mb-6 text-red-600">{syncError}</div> : null}
      {lastSyncAt ? (
        <div className="mb-4 text-xs font-medium text-slate-500">
          Last synced {new Date(lastSyncAt).toLocaleTimeString()}
        </div>
      ) : null}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600">
            Gate Result
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {gatePercent}%
          </div>
          <div className="text-xs text-slate-500">
            {attempt?.result?.readinessBand ?? "unknown"}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600">
            Recovery Progress
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
            {recoveryProgressPercent}%
          </div>
          <div className="text-xs text-slate-500">
            {completedCount} / {questions.length} drills completed
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600">
            Priority Leak
          </div>
          <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
            {(topCriticalLeak ?? focusLeaks[0] ?? "No leak signal").replaceAll("_", " ")}
          </div>
          <div className="text-xs text-slate-500">{continuityMessage}</div>
        </div>
      </div>

      <MobilePriorityPanel
        eyebrow="Mobile Priority"
        title={`Recovery • ${currentQuestion.topic}`}
        summary={
          showFeedback
            ? "Read the feedback first, then move to the next drill only after the missing points make sense."
            : "Start with the active drill, then jump to the evidence only if you need help understanding the leak."
        }
        chips={focusLeakLabels}
        primaryLink={{
          label: showFeedback && currentQuestionIndex === questions.length - 1
            ? "Finish Recovery"
            : "Jump To Drill",
          onClick:
            showFeedback && currentQuestionIndex === questions.length - 1
              ? () => {
                  window.location.href = `/dashboard?subject=${subjectCode}`;
                }
              : () => scrollToId("practice-drill"),
        }}
        secondaryLink={{ label: "Back To Dashboard", href: `/dashboard?subject=${subjectCode}` }}
        jumpLinks={[
          { label: "Recovery Context", onClick: () => scrollToId("practice-context") },
          { label: "Current Drill", onClick: () => scrollToId("practice-drill") },
          { label: "Support Page", href: `/practice/support?subject=${subjectCode}` },
        ]}
      />

      <div id="practice-context" className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
        <div className="text-xs font-bold uppercase tracking-[0.18em]">
          Active Recovery Context
        </div>
        <div className="mt-2 font-semibold text-slate-900 dark:text-white">
          {activeAssessment.code}: {activeAssessment.title}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(focusLeaks.length ? focusLeaks : activeAssessment.questions?.slice(0, 3).map((item) => item.leak) ?? []).map(
            (leak) => (
              <span
                key={leak}
                className="rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-700 dark:bg-zinc-900 dark:text-slate-200"
              >
                {leak.replaceAll("_", " ")}
              </span>
            )
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowContextDetails((current) => !current)}
          className="mt-4 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-zinc-900 dark:text-amber-200 dark:hover:bg-amber-950/30"
        >
          {showContextDetails ? "Hide full rationale" : "Show full rationale"}
        </button>
        {showContextDetails ? (
          <p className="mt-3 text-xs leading-6">{activeAssessment.sourceRationale ?? activeAssessment.target}</p>
        ) : null}
        <div className="mt-4">
          {isCriticalRecovery ? (
            <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200">
              Critical recovery protocol: get at least one <strong>strong</strong> verdict on the top leak
              ({topCriticalLeak?.replaceAll("_", " ") ?? "top leak"}) and complete the screenshot evidence checklist
              before finishing recovery.
            </div>
          ) : null}
          {assignedSupportAssetCount > 0 || supportNote ? (
            <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
              Lecturer assigned support: {assignedSupportAssetCount} asset
              {assignedSupportAssetCount === 1 ? "" : "s"} for this gate.
              {supportNote ? (
                <>
                  {" "}
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() => setShowSupportDetails((current) => !current)}
                  >
                    {showSupportDetails ? "Hide note" : "Show note"}
                  </button>
                </>
              ) : null}
              {showSupportDetails && supportNote ? ` ${supportNote}` : ""}
            </div>
          ) : null}
          {deepEndGateUnlocked ? (
            <Link
              href={{ pathname: "/practice/support", query: { subject: subjectCode } }}
              className="inline-flex rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-zinc-950 dark:text-amber-200 dark:hover:bg-amber-950/40"
            >
              {assignedSupportAssetCount > 0
                ? "Open assigned support pack"
                : "Open support materials and lecturer rationale"}
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex cursor-not-allowed rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-400"
            >
              Support locked until first deep-end attempt
            </button>
          )}
          {!deepEndGateUnlocked ? (
            <p className="mt-2 text-xs text-slate-500">
              Deep-end mode is active. Answer at least one recovery question before opening guided support.
            </p>
          ) : null}
        </div>
      </div>

      {isCriticalRecovery ? (
        <div className="mb-8 rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
          <div className="text-xs font-bold uppercase tracking-[0.18em]">
            Screenshot Evidence Checklist (Critical Band)
          </div>
          <p className="mt-2 text-xs">
            Mark each step only after capturing real software screenshots for lecturer review.
          </p>
          <div className="mt-3 space-y-2">
            {[
              { key: "setup", label: "Setup screenshot captured" },
              { key: "correction", label: "In-progress correction screenshot captured" },
              { key: "final", label: "Final output screenshot captured" },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={screenshotChecklist[item.key as keyof typeof screenshotChecklist]}
                  onChange={(event) =>
                    setScreenshotChecklist((current) => ({
                      ...current,
                      [item.key]: event.target.checked,
                    }))
                  }
                />
                {item.label}
              </label>
            ))}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {criticalChecklistItems.map((item) => (
              <div
                key={item.key}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  item.passed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                    : "border-red-200 bg-red-50 text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
                }`}
              >
                {item.label}: {item.passed ? "Complete" : "Pending"}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div id="practice-drill" className="bg-white dark:bg-zinc-900 p-8 rounded-xl shadow-sm border border-slate-200 dark:border-zinc-800 mb-8">
        <div className="mb-6 grid gap-2 sm:grid-cols-4">
          {[
            { label: "Step 1", text: "Read the drill", active: true },
            { label: "Step 2", text: "Write your answer", active: true },
            { label: "Step 3", text: "Check feedback", active: showFeedback },
            { label: "Step 4", text: "Continue", active: showFeedback },
          ].map((step) => (
            <div
              key={step.label}
              className={`rounded-xl px-3 py-3 text-sm ${
                step.active
                  ? "bg-amber-50 text-amber-950 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-100 dark:ring-amber-900/40"
                  : "bg-slate-50 text-slate-500 ring-1 ring-slate-200 dark:bg-zinc-950 dark:text-slate-400 dark:ring-zinc-800"
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-[0.16em]">
                {step.label}
              </div>
              <div className="mt-1 font-semibold">{step.text}</div>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center mb-6 gap-4">
          <span className="inline-block px-3 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs font-bold rounded-full uppercase tracking-wider">
            {currentQuestion.topic}
          </span>
          <span className="text-sm font-medium text-slate-500">
            Question {currentQuestionIndex + 1} of {questions.length}
          </span>
        </div>

        <h2 className="text-2xl font-medium text-slate-900 dark:text-white mb-6 leading-relaxed">
          {currentQuestion.text}
        </h2>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Step 2: Your answer or method
          </label>
          <textarea
            className="w-full h-32 p-4 border border-slate-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none resize-none"
            placeholder="Type your formula or explanation here..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={showFeedback}
          />
        </div>

        {!showFeedback ? (
          <button
            onClick={checkAnswer}
            disabled={!answer.trim()}
            className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-lg transition-colors"
          >
            Check Answer
          </button>
        ) : (
          <div
            className={`p-6 rounded-lg mb-6 border ${
              feedbackResult === "strong"
                ? "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800"
                : feedbackResult === "partial"
                  ? "bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800"
                : "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800"
            }`}
          >
            <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
              Step 3: Feedback
            </div>
            <h3
              className={`text-xl font-bold mb-2 ${
                feedbackResult === "strong"
                  ? "text-green-800 dark:text-green-300"
                  : feedbackResult === "partial"
                    ? "text-amber-800 dark:text-amber-300"
                  : "text-red-800 dark:text-red-300"
              }`}
            >
              {feedbackResult === "strong"
                ? "Strong answer for this drill."
                : feedbackResult === "partial"
                  ? "Partly correct. Tighten the missing points."
                  : "Not correct yet. Fix the method."}
            </h3>
            {evaluation ? (
              <div className="mb-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                Memo coverage: {evaluation.earnedPoints}/{evaluation.totalPoints} point
                {evaluation.totalPoints === 1 ? "" : "s"} ({evaluation.percent}%)
              </div>
            ) : null}
            {evaluation?.matchedPoints.length ? (
              <div className="mb-3 text-sm text-slate-700 dark:text-slate-300">
                <strong>Covered:</strong> {evaluation.matchedPoints.join(", ")}
              </div>
            ) : null}
            {evaluation?.missedPoints.length ? (
              <div className="mb-4 text-sm text-slate-700 dark:text-slate-300">
                <strong>Still missing:</strong> {evaluation.missedPoints.join(", ")}
              </div>
            ) : null}
            <div className="mt-4 text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              <strong>Explanation & Method:</strong>
              <br />
              {currentQuestion.explanation}
            </div>
          </div>
        )}
      </div>

      {showFeedback && currentQuestionIndex === questions.length - 1 ? (
        <div className="mb-8 rounded-[1.75rem] border border-green-200 bg-green-50 p-6 text-green-950 shadow-sm dark:border-green-900/40 dark:bg-green-950/20 dark:text-green-100">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-green-700 dark:text-green-300">
            Recovery Summary
          </div>
          <h3 className="mt-2 text-2xl font-black tracking-tight">
            Targeted recovery completed
          </h3>
          <p className="mt-3 text-sm leading-7">
            You completed {Object.keys(completedVerdicts).length} of {questions.length} drills.
            Strong: {verdictSummary.strong}. Partial: {verdictSummary.partial}. Weak: {verdictSummary.weak}.
          </p>
          <p className="mt-3 text-sm leading-7">
            Next move: return to the dashboard, check whether the dominant leaks now make sense, and only then reopen the next gate or support material if needed.
          </p>
        </div>
      ) : null}

      <div className="flex justify-between items-center gap-4">
        <Link
          href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
          className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          Back to dashboard
        </Link>

        {showFeedback &&
          (currentQuestionIndex === questions.length - 1 ? (
            <Link
              href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
              className={`px-8 py-3 text-white font-bold rounded-lg transition-colors shadow-md ${
                canCompleteCriticalPath
                  ? "bg-green-600 hover:bg-green-700"
                  : "pointer-events-none bg-slate-400"
              }`}
            >
              Step 4: Finish Recovery
            </Link>
          ) : (
            <button
              onClick={nextQuestion}
              disabled={
                isCriticalRecovery &&
                isCurrentTopLeakQuestion &&
                feedbackResult !== "strong"
              }
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
            >
              Step 4: Next Drill
            </button>
          ))}
      </div>
      {isCriticalRecovery && !canCompleteCriticalPath ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200">
          Finish is locked until critical protocol is complete: strong top-leak verdict + all screenshot evidence checks.
        </div>
      ) : null}
      <StudentHelpFab subjectCode={subjectCode} />
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading recovery...</div>}>
      <PracticePageContent />
    </Suspense>
  );
}
