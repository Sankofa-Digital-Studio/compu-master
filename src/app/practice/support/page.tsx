"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import AssetCollection from "@/components/AssetCollection";
import EvidenceCollection from "@/components/EvidenceCollection";
import StudentHelpFab from "@/components/StudentHelpFab";
import {
  getSubjectAssets,
  getExtractedEvidenceItems,
} from "@/lib/contentRegistry";
import { getAssetTraceReason, getTopLeaks } from "@/lib/supportIntervention";
import {
  getDefaultAssessmentId,
  getSubjectDefinition,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import type { AttemptState, LeakCode, SubjectCode } from "@/lib/interventionAttempt";
import { getRemediationQuestions } from "@/lib/remediationPractice";
import {
  readStoredStudentCode,
  readStoredSubjectCode,
  recoverStudentAccessOrRedirect,
} from "@/lib/studentSession";
import { trackStudentEvent } from "@/lib/studentEventClient";

type ReleaseState = {
  subjectCode: SubjectCode;
  studentCode: string;
  releasedAssessmentId: string;
  updatedAt: number;
};

type StorageMode = "file" | "memory";
const STUDENT_ACCESS_REQUIRED = "student_access_required";
type SupportAssignment = {
  studentCode: string;
  subjectCode: SubjectCode;
  assessmentId: string;
  assetIds: string[];
  note?: string;
  assignedAt: number;
  updatedAt: number;
};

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

function PracticeSupportContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const supportMode = (searchParams.get("mode") ?? "").trim().toLowerCase();
  const subject = getSubjectDefinition(subjectCode);
  const studentCode = readStoredStudentCode();
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [supportAssignment, setSupportAssignment] = useState<SupportAssignment | null>(
    null
  );
  const [loading, setLoading] = useState(Boolean(studentCode));
  const [error, setError] = useState("");
  const trackedOpenEventKey = useRef("");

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
      setError("");

      try {
        const releaseData = await loadRelease(studentCode, subjectCode);
        const activeAssessmentId =
          releaseData.release?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
        const [attemptData, supportData] = await Promise.all([
          loadAttempt(studentCode, subjectCode, activeAssessmentId),
          loadSupportAssignments(subjectCode, activeAssessmentId),
        ]);

        if (!cancelled) {
          setRelease(releaseData.release);
          setAttempt(attemptData.attempt);
          setSupportAssignment(supportData.assignments[0] ?? null);
        }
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
          setError("Could not load support materials for the active recovery set.");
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
  const assignedSupportAssetIds = useMemo(
    () => supportAssignment?.assetIds ?? [],
    [supportAssignment]
  );
  const assignedAssetTrace = useMemo(() => {
    const assetsById = new Map(getSubjectAssets(subjectCode).map((asset) => [asset.id, asset]));
    const topLeaks = getTopLeaks(attempt?.leakCounts, 3);
    return assignedSupportAssetIds
      .map((assetId) => {
        const asset = assetsById.get(assetId);
        if (!asset) {
          return null;
        }
        return {
          assetId,
          label: asset.shortLabel,
          reason: getAssetTraceReason(asset.shortLabel, asset.description, topLeaks),
        };
      })
      .filter(Boolean) as Array<{ assetId: string; label: string; reason: string }>;
  }, [assignedSupportAssetIds, attempt?.leakCounts, subjectCode]);
  const assignedSupportNote = supportAssignment?.note?.trim() ?? "";
  const effectiveRecoveryAssetIds = useMemo(
    () =>
      Array.from(
        new Set([
          ...(activeAssessment.remediationAssetIds ?? []),
          ...assignedSupportAssetIds,
          ...recoveryAssetIds,
        ])
      ),
    [activeAssessment.remediationAssetIds, assignedSupportAssetIds, recoveryAssetIds]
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

  useEffect(() => {
    if (!studentCode) {
      return;
    }

    const eventKey = `${studentCode}::${subjectCode}::${activeAssessmentId}`;
    if (trackedOpenEventKey.current === eventKey) {
      return;
    }

    trackedOpenEventKey.current = eventKey;
    void trackStudentEvent({
      eventName: "support_pack_opened",
      subjectCode,
      assessmentId: activeAssessmentId,
      metadata: {
        assignedSupportAssetCount: assignedSupportAssetIds.length,
        evidenceCount,
      },
    });
  }, [
    activeAssessmentId,
    assignedSupportAssetIds.length,
    evidenceCount,
    studentCode,
    subjectCode,
  ]);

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
      <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200">
        {(studentCode || "Student")} · {subjectCode.toUpperCase()} ·{" "}
        {supportMode === "support" ? "Assigned support" : supportMode === "resources" ? "Reading resources" : "Recovery support"}
      </div>
      <div className="mb-8 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-600">
          {supportMode === "resources"
            ? "Resources"
            : supportMode === "support"
              ? "Assigned Support"
              : "Recovery Support"}
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
          {supportMode === "resources"
            ? "Reading and Asset Resources"
            : supportMode === "support"
              ? "Assigned Support Interventions"
              : "Support Materials and Rationale"}
        </h1>
        <p className="mt-4 max-w-3xl text-slate-600 dark:text-slate-300">
          {supportMode === "resources"
            ? "This view is for non-critical reading and assets. Use Recovery for drills and Support for assigned interventions."
            : supportMode === "support"
              ? "This view is for lecturer-assigned interventions linked to your active gate."
              : "This page keeps the evidence, paper links, and rationale out of the main recovery flow."}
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
        {assignedSupportAssetIds.length > 0 || assignedSupportNote ? (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
            Lecturer assignment for this gate: {assignedSupportAssetIds.length} asset
            {assignedSupportAssetIds.length === 1 ? "" : "s"}.
            {assignedSupportNote ? ` ${assignedSupportNote}` : ""}
            {assignedAssetTrace.length ? (
              <div className="mt-3 space-y-1 text-xs">
                {assignedAssetTrace.map((item) => (
                  <div key={item.assetId}>
                    <span className="font-semibold">{item.label}:</span> {item.reason}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href={{ pathname: "/practice", query: { subject: subjectCode } }}
            className="rounded-xl bg-slate-950 px-5 py-3 text-center text-sm font-bold text-white hover:bg-slate-800"
          >
            Back To Recovery Drills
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

      <div className="mb-8 rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
        <div className="text-xs font-bold uppercase tracking-[0.18em]">
          Real-Application Screenshot Workflow
        </div>
        <p className="mt-2">
          To improve transfer into actual Word/Excel/Access tasks, capture screenshots of the
          working steps, not only final answers.
        </p>
        <ul className="mt-3 space-y-1 text-xs">
          <li>- Screenshot 1: initial setup (file name, layout, or formula bar).</li>
          <li>- Screenshot 2: in-progress correction where the leak is addressed.</li>
          <li>- Screenshot 3: final output aligned to memo/marking requirement.</li>
        </ul>
        <p className="mt-3 text-xs">
          Lecturers should map at least one screenshot-based task per dominant leak so learners can
          connect abstract feedback to authentic software actions.
        </p>
      </div>

      {supportMode !== "support" ? (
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
      ) : null}

      <div className="mb-8">
        <AssetCollection
          title={
            supportMode === "support"
              ? "Assigned Support Interventions"
              : "Recovery Resource Pack"
          }
          description={
            supportMode === "support"
              ? "These are the lecturer-assigned interventions for this active gate."
              : "These linked labs and guides support the current recovery set, including lecturer-assigned assets."
          }
          assetIds={
            supportMode === "support" && assignedSupportAssetIds.length
              ? assignedSupportAssetIds
              : effectiveRecoveryAssetIds
          }
          emptyMessage="No mapped assets for this view yet."
        />
      </div>
      <StudentHelpFab subjectCode={subjectCode} />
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
