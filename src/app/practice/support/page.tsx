"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import AssetCollection from "@/components/AssetCollection";
import EvidenceCollection from "@/components/EvidenceCollection";
import {
  getSubjectAssets,
  getExtractedEvidenceItems,
} from "@/lib/contentRegistry";
import {
  getDefaultAssessmentId,
  getSubjectDefinition,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import type { AttemptState, LeakCode, SubjectCode } from "@/lib/interventionAttempt";
import { getRemediationQuestions } from "@/lib/remediationPractice";
import { readStoredStudentCode, readStoredSubjectCode } from "@/lib/studentSession";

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

function PracticeSupportContent() {
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const subject = getSubjectDefinition(subjectCode);
  const studentCode = readStoredStudentCode();
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [loading, setLoading] = useState(Boolean(studentCode));
  const [error, setError] = useState("");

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
      setError("");

      try {
        const releaseData = await loadRelease(studentCode, subjectCode);
        const activeAssessmentId =
          releaseData.release?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
        const attemptData = await loadAttempt(studentCode, subjectCode, activeAssessmentId);

        if (!cancelled) {
          setRelease(releaseData.release);
          setAttempt(attemptData.attempt);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load support materials for the active recovery set.");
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
  const recoveryQuestions = useMemo(
    () =>
      getRemediationQuestions({
        subjectCode,
        focusLeaks,
        activeAssessment,
        limit: 6,
      }),
    [activeAssessment, focusLeaks, subjectCode]
  );
  const recoveryAssetIds = useMemo(
    () =>
      getSubjectAssets(subjectCode)
        .filter((asset) => asset.recommendedUse.includes("recovery"))
        .map((asset) => asset.id),
    [subjectCode]
  );
  const drillEvidenceIds = useMemo(
    () =>
      Array.from(
        new Set(
          recoveryQuestions.flatMap((question) => question.extractedEvidenceIds ?? [])
        )
      ),
    [recoveryQuestions]
  );
  const evidenceCount = getExtractedEvidenceItems(drillEvidenceIds).length;

  if (!studentCode) {
    return (
      <div className="mx-auto mt-8 max-w-4xl p-4 sm:p-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Student lock required
          </h1>
          <p className="mt-4 text-slate-600 dark:text-slate-400">
            Open student access first, then return to recovery support.
          </p>
          <Link
            href={{ pathname: "/students", query: { subject: subjectCode } }}
            className="mt-6 inline-flex rounded-xl bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700"
          >
            Open Student Access
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-8 max-w-5xl p-4 sm:p-8">
      <div className="mb-8 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-600">
          Recovery Support
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
          Support Materials and Rationale
        </h1>
        <p className="mt-4 max-w-3xl text-slate-600 dark:text-slate-300">
          This page keeps the evidence, paper links, and rationale out of the main recovery flow.
          Students can open it when they need support. Lecturers can use it as the justification layer
          behind the current recovery set.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            {activeAssessment.code}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-slate-700 dark:bg-zinc-950 dark:text-slate-300">
            {focusLeaks.length || 0} focus leaks
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-slate-700 dark:bg-zinc-950 dark:text-slate-300">
            {evidenceCount} evidence items
          </span>
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href={{ pathname: "/practice", query: { subject: subjectCode } }}
            className="rounded-xl bg-slate-950 px-5 py-3 text-center text-sm font-bold text-white hover:bg-slate-800"
          >
            Back To Recovery
          </Link>
          <Link
            href="/teacher-access?next=/admin"
            className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-bold text-slate-900 hover:bg-slate-50 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-800"
          >
            Lecturer Access
          </Link>
        </div>
      </div>

      {error ? <div className="mb-6 text-red-600">{error}</div> : null}
      {loading ? <div className="mb-6 text-slate-500">Loading support materials...</div> : null}

      <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
        <div className="text-xs font-bold uppercase tracking-[0.18em]">
          Active Recovery Context
        </div>
        <div className="mt-2 font-semibold text-slate-900 dark:text-white">
          {activeAssessment.code}: {activeAssessment.title}
        </div>
        <p className="mt-2">{activeAssessment.sourceRationale ?? activeAssessment.target}</p>
      </div>

      <div className="mb-8">
        <EvidenceCollection
          title="Recovery Set Evidence"
          description="A single evidence view for the active recovery set rather than repeating source justification under every drill."
          evidenceIds={Array.from(
            new Set([...(activeAssessment.extractedEvidenceIds ?? []), ...drillEvidenceIds])
          )}
          emptyMessage="No extracted evidence has been mapped to this recovery set yet."
        />
      </div>

      <div className="mb-8">
        <AssetCollection
          title="Recovery Resource Pack"
          description="These linked labs and guides support the current recovery set."
          assetIds={Array.from(
            new Set([...(activeAssessment.remediationAssetIds ?? []), ...recoveryAssetIds])
          )}
          emptyMessage="No recovery resources have been mapped for this subject yet."
        />
      </div>
    </div>
  );
}

export default function PracticeSupportPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading recovery support...</div>}>
      <PracticeSupportContent />
    </Suspense>
  );
}
