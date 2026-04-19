"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import AssetCollection from "@/components/AssetCollection";
import EvidenceCollection from "@/components/EvidenceCollection";
import MobilePriorityPanel from "@/components/MobilePriorityPanel";
import SubjectSwitcher from "@/components/SubjectSwitcher";
import { getSubjectAssets } from "@/lib/contentRegistry";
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
  writeStoredSubjectCode,
} from "@/lib/studentSession";

type ReleaseState = {
  subjectCode: SubjectCode;
  studentCode: string;
  releasedAssessmentId: string;
  updatedAt: number;
};

type StorageMode = "file" | "memory";

async function loadRelease(studentCode: string, subjectCode: SubjectCode) {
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

async function loadAttempt(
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

function PracticePageContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const subject = getSubjectDefinition(subjectCode);
  const studentCode = readStoredStudentCode();
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [loading, setLoading] = useState(Boolean(studentCode));
  const [syncError, setSyncError] = useState("");
  const recoveryAssetIds = useMemo(
    () =>
      getSubjectAssets(subjectCode)
        .filter((asset) => asset.recommendedUse.includes("recovery"))
        .map((asset) => asset.id),
    [subjectCode]
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackResult, setFeedbackResult] = useState<"strong" | "partial" | "weak" | null>(null);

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

    async function hydrate() {
      setLoading(true);
      setSyncError("");

      try {
        const releaseData = await loadRelease(studentCode, subjectCode);
        const activeAssessmentId =
          releaseData.release?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
        const attemptData = await loadAttempt(studentCode, subjectCode, activeAssessmentId);

        if (cancelled) {
          return;
        }

        setRelease(releaseData.release);
        setAttempt(attemptData.attempt);
      } catch {
        if (!cancelled) {
          setSyncError("Could not load recovery context from the active gate.");
          setRelease(null);
          setAttempt(null);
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
  }, [studentCode, subjectCode]);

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

  const checkAnswer = () => {
    const result = evaluateRemediationAnswer(currentQuestion, answer);
    setFeedbackResult(result.verdict);
    setShowFeedback(true);
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setAnswer("");
      setShowFeedback(false);
      setFeedbackResult(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-8 mt-6">
      <div className="mb-8">
        <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
      </div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
          {subject.title} Recovery
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Use this area only for directed remediation after a locked gate exposes a leak. This recovery set is now tied to the active gate and last saved leak pattern.
        </p>
      </div>

      {syncError ? <div className="mb-6 text-red-600">{syncError}</div> : null}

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
          href:
            showFeedback && currentQuestionIndex === questions.length - 1
              ? `/dashboard?subject=${subjectCode}`
              : "#practice-drill",
        }}
        secondaryLink={{ label: "Back To Dashboard", href: `/dashboard?subject=${subjectCode}` }}
        jumpLinks={[
          { label: "Recovery Context", href: "#practice-context" },
          { label: "Current Drill", href: "#practice-drill" },
          { label: "Drill Evidence", href: "#practice-evidence" },
        ]}
      />

      <div id="practice-context" className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
        <div className="text-xs font-bold uppercase tracking-[0.18em]">
          Active Recovery Context
        </div>
        <div className="mt-2 font-semibold text-slate-900 dark:text-white">
          {activeAssessment.code}: {activeAssessment.title}
        </div>
        <p className="mt-2">{activeAssessment.sourceRationale ?? activeAssessment.target}</p>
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
      </div>

      <div className="mb-8">
        <EvidenceCollection
          title="Extracted Basis For This Recovery Set"
          description="These extracted points show the paper, memo, or guide patterns behind the active gate."
          evidenceIds={activeAssessment.extractedEvidenceIds ?? []}
          emptyMessage="No extracted evidence has been attached to this active gate yet."
        />
      </div>

      <div id="practice-drill" className="bg-white dark:bg-zinc-900 p-8 rounded-xl shadow-sm border border-slate-200 dark:border-zinc-800 mb-8">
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

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Your Answer / Method:
          </label>
          <textarea
            className="w-full h-32 p-4 border border-slate-300 dark:border-zinc-700 rounded-lg bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none resize-none"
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

      <div id="practice-evidence" className="mb-8">
        <EvidenceCollection
          title="Evidence For This Drill"
          description="These extracted points explain why this specific recovery drill matters."
          evidenceIds={currentQuestion.extractedEvidenceIds ?? []}
          emptyMessage="No extracted evidence has been attached to this drill yet."
        />
      </div>

      <div className="mb-8">
        <AssetCollection
          title="Source-Backed Recovery Pack"
          description="These archive resources are now linked into the app as the remediation layer for this subject."
          assetIds={recoveryAssetIds}
          emptyMessage="No recovery pack has been mapped for this subject yet."
        />
      </div>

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
              className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-colors shadow-md"
            >
              Finish Targeted Recovery
            </Link>
          ) : (
            <button
              onClick={nextQuestion}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
            >
              Next Question
            </button>
          ))}
      </div>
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
