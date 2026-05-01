"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import AssetCollection from "@/components/AssetCollection";
import EvidenceCollection from "@/components/EvidenceCollection";
import ExpandableSection from "@/components/ExpandableSection";
import LearnerProgressRibbon from "@/components/LearnerProgressRibbon";
import MobilePriorityPanel from "@/components/MobilePriorityPanel";
import StudentActionRail from "@/components/StudentActionRail";
import SupportDetailPanel from "@/components/SupportDetailPanel";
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
} from "@/lib/interventionAttempt";
import {
  hasSeenStudentHint,
  markStudentHintSeen,
  readStoredAllocatedNumber,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCode,
  writeStoredSubjectCode,
} from "@/lib/studentSession";
import { trackStudentEvent } from "@/lib/studentEventClient";
import type { ScriptUploadState } from "@/lib/interventionStore";
import {
  buildFocusedLearningPath,
  createDefaultAcademicProfile,
  getRiskTag,
  curateMixedPaper,
  getCourseworkSummary,
  getTargetSummary,
  getWeaknessAreas,
  supportsAcademicProfile,
  type StudentAcademicProfile,
} from "@/lib/studentPerformance";
import { getReadinessPlainLanguage } from "@/lib/readinessLanguage";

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

type StudentEvent = {
  id: number;
  eventName: string;
  actor: "student" | "teacher" | "system";
  studentCode: string;
  subjectCode: SubjectCode | null;
  assessmentId: string | null;
  metadata: Record<string, string | number | boolean>;
  createdAt: number;
};

type RecoveryLoopSignal = {
  completedAt: number;
  drillsCompleted: number;
  strong: number;
  partial: number;
  weak: number;
  percent: number;
  readinessDelta: number;
};
type ResumeAction = {
  label: string;
  href: string;
};
const STUDENT_ACCESS_REQUIRED = "student_access_required";

function readStoredCode() {
  return readStoredStudentCode();
}

async function fetchRelease(studentCode: string, subjectCode: SubjectCode) {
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

async function fetchAttempt(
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

async function fetchProfile(studentCode: string, subjectCode: SubjectCode) {
  const response = await fetch(
    `/api/intervention/profile?studentCode=${encodeURIComponent(studentCode)}&subjectCode=${encodeURIComponent(subjectCode)}`,
    { cache: "no-store" }
  );

  if (response.status === 401 || response.status === 403) {
    throw new Error(STUDENT_ACCESS_REQUIRED);
  }

  if (!response.ok) {
    throw new Error("Failed to load profile");
  }

  return (await response.json()) as {
    profile: StudentAcademicProfile | null;
    storageMode?: StorageMode;
  };
}

async function saveProfile(profile: StudentAcademicProfile) {
  const response = await fetch("/api/intervention/profile", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(profile),
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error(STUDENT_ACCESS_REQUIRED);
  }

  if (!response.ok) {
    throw new Error("Failed to save profile");
  }

  return (await response.json()) as {
    profile: StudentAcademicProfile;
    storageMode?: StorageMode;
  };
}

async function fetchSupportAssignments(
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
    return { assignments: [] as SupportAssignment[] };
  }

  return (await response.json()) as {
    assignments: SupportAssignment[];
  };
}

async function fetchStudentEvents(subjectCode: SubjectCode, assessmentId?: string) {
  const params = new URLSearchParams({
    subjectCode,
    limit: "200",
  });
  if (assessmentId) {
    params.set("assessmentId", assessmentId);
  }
  const response = await fetch(`/api/intervention/events?${params.toString()}`, {
    cache: "no-store",
  });

  if (response.status === 401 || response.status === 403) {
    return { events: [] as StudentEvent[] };
  }

  if (!response.ok) {
    return { events: [] as StudentEvent[] };
  }

  return (await response.json()) as {
    events: StudentEvent[];
  };
}

async function fetchStudentUploads(subjectCode: SubjectCode, assessmentCode?: string) {
  const params = new URLSearchParams({
    subjectCode,
  });
  if (assessmentCode) {
    params.set("assessmentCode", assessmentCode);
  }
  const response = await fetch(`/api/intervention/student-uploads?${params.toString()}`, {
    cache: "no-store",
  });

  if (response.status === 401 || response.status === 403) {
    return { uploads: [] as ScriptUploadState[] };
  }

  if (!response.ok) {
    return { uploads: [] as ScriptUploadState[] };
  }

  return (await response.json()) as {
    uploads: ScriptUploadState[];
  };
}

function toNumber(value: string | number | boolean | undefined, fallback = 0) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
}

function deriveRecoveryLoopSignal(events: StudentEvent[]): RecoveryLoopSignal | null {
  const latest = events.find((event) => event.eventName === "recovery_completed");
  if (!latest) {
    return null;
  }

  const drillsCompleted = Math.max(1, toNumber(latest.metadata.drillsCompleted, 1));
  const strong = Math.max(0, toNumber(latest.metadata.strong, 0));
  const partial = Math.max(0, toNumber(latest.metadata.partial, 0));
  const weak = Math.max(0, toNumber(latest.metadata.weak, 0));
  const percent = Math.round(((strong + partial * 0.5) / drillsCompleted) * 100);
  const readinessDelta = Math.max(-8, Math.min(12, Math.round((percent - 50) / 8)));

  return {
    completedAt: latest.createdAt,
    drillsCompleted,
    strong,
    partial,
    weak,
    percent,
    readinessDelta,
  };
}

function deriveStreakFromEvents(events: StudentEvent[]) {
  const gateSubmissions = events
    .filter((event) => event.eventName === "gate_submitted")
    .map((event) => {
      const date = new Date(event.createdAt);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    });

  const uniqueDays = Array.from(new Set(gateSubmissions)).sort((a, b) => b - a);
  if (!uniqueDays.length) {
    return 0;
  }

  let streak = 1;
  for (let index = 0; index < uniqueDays.length - 1; index += 1) {
    const diffDays = Math.round((uniqueDays[index] - uniqueDays[index + 1]) / (24 * 60 * 60 * 1000));
    if (diffDays === 1) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

function deriveBadges(events: StudentEvent[], readiness: number, topLeakCount: number) {
  const badges: string[] = [];
  if (events.some((event) => event.eventName === "recovery_completed")) {
    badges.push("Recovery Finisher");
  }
  if (events.some((event) => event.eventName === "support_pack_opened")) {
    badges.push("Support Explorer");
  }
  if (readiness >= 80) {
    badges.push("Readiness Anchor");
  }
  if (topLeakCount === 0 && readiness >= 65) {
    badges.push("Leak Stabiliser");
  }
  return badges.slice(0, 4);
}

function buildSevenDayPlan(
  topLeaks: Array<[string, number]>,
  progressionStatus: string,
  readiness: number
) {
  const leaks = topLeaks.map(([leak]) => leak.replaceAll("_", " "));
  const focus = leaks[0] ?? "current gate method";
  const second = leaks[1] ?? focus;

  const plan = [
    `Day 1: Re-open gate summary and isolate ${focus}.`,
    `Day 2: Run targeted recovery drills for ${focus} and log one correction note.`,
    `Day 3: Use support pack assets linked to ${second}.`,
    "Day 4: Perform timed mini-practice and validate output against memo logic.",
    "Day 5: Complete one strict review cycle (setup, correction, final evidence).",
    "Day 6: Reattempt weak leak steps with no prompts.",
    "Day 7: Reflect and prepare release request evidence for lecturer review.",
  ];

  if (progressionStatus === "ready_for_release" && readiness >= 65) {
    plan[6] = "Day 7: Submit release request and schedule reinforcement drill.";
  }

  return plan;
}

function getReadinessBandFromPercent(percent: number) {
  if (percent >= 80) {
    return "exam_ready" as const;
  }
  if (percent >= 65) {
    return "developing" as const;
  }
  if (percent >= 50) {
    return "unstable" as const;
  }
  return "critical" as const;
}

function parseMarkValue(value: string) {
  if (!value.trim()) {
    return null;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function formatAssessmentCodeLabel(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatUploadKindLabel(kind: ScriptUploadState["uploadKind"]) {
  switch (kind) {
    case "semester_marks":
      return "Semester Marks";
    case "semester_review":
      return "Semester Review";
    case "question_bank_archive":
      return "Question Bank Archive";
    case "memo_rubric":
      return "Memo / Rubric";
    case "script_photo":
      return "Script Photo";
    case "lecturer_comment":
      return "Lecturer Comment";
    case "leak_tags":
      return "Leak Tags";
    default:
      return "Resource";
  }
}

function DashboardPageContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const subject = getSubjectDefinition(subjectCode);
  const assessments = subject.assessments;
  const academicEnabled = supportsAcademicProfile(subjectCode);

  const [studentCode] = useState(() => readStoredCode());
  const [release, setRelease] = useState<ReleaseState | null>(null);
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [supportAssignment, setSupportAssignment] = useState<SupportAssignment | null>(
    null
  );
  const [studentUploads, setStudentUploads] = useState<ScriptUploadState[]>([]);
  const [studentEvents, setStudentEvents] = useState<StudentEvent[]>([]);
  const [recoveryLoopSignal, setRecoveryLoopSignal] = useState<RecoveryLoopSignal | null>(
    null
  );
  const [academicProfile, setAcademicProfile] = useState<StudentAcademicProfile | null>(
    null
  );
  const [storageMode, setStorageMode] = useState<StorageMode | null>(null);
  const [loading, setLoading] = useState(() => Boolean(readStoredCode()));
  const [error, setError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [showFirstUseGuide, setShowFirstUseGuide] = useState(false);
  const trackedDashboardEventKey = useRef("");

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);

  useEffect(() => {
    if (!studentCode) {
      setLoading(false);
      setRelease(null);
      setAttempt(null);
      setSupportAssignment(null);
      setStudentUploads([]);
      setStudentEvents([]);
      setRecoveryLoopSignal(null);
      setAcademicProfile(null);
      return;
    }

    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [releaseData, profileResult] = await Promise.all([
          fetchRelease(studentCode, subjectCode),
          academicEnabled
            ? fetchProfile(studentCode, subjectCode).then((value) => ({
                ok: true as const,
                value,
              })).catch(() => ({ ok: false as const, value: null }))
            : Promise.resolve({ ok: true as const, value: null }),
        ]);
        const nextRelease = releaseData.release;
        const releasedAssessmentId =
          nextRelease?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
        const attemptData = await fetchAttempt(studentCode, subjectCode, releasedAssessmentId);
        const [supportData, eventsData, uploadsData] = await Promise.all([
          fetchSupportAssignments(subjectCode, releasedAssessmentId),
          fetchStudentEvents(subjectCode),
          fetchStudentUploads(subjectCode),
        ]);

        if (cancelled) {
          return;
        }

        setRelease(nextRelease);
        setAttempt(attemptData.attempt);
        setSupportAssignment(supportData.assignments[0] ?? null);
        setStudentUploads(uploadsData.uploads);
        setStudentEvents(eventsData.events);
        setRecoveryLoopSignal(
          deriveRecoveryLoopSignal(
            eventsData.events.filter(
              (event) =>
                !event.assessmentId || event.assessmentId === releasedAssessmentId
            )
          )
        );
        setAcademicProfile(
          academicEnabled
            ? profileResult.value?.profile ??
                createDefaultAcademicProfile(subjectCode, studentCode)
            : null
        );
        setStorageMode(
          attemptData.storageMode ??
            profileResult.value?.storageMode ??
            releaseData.storageMode ??
            null
        );
        setLastSyncAt(Date.now());
        if (academicEnabled && !profileResult.ok) {
          setError("Synced core gate data; academic profile sync is temporarily unavailable.");
        }
      } catch (error) {
        if (!cancelled) {
          if (error instanceof Error && error.message === STUDENT_ACCESS_REQUIRED) {
            window.location.href = `/students?subject=${subjectCode}`;
            return;
          }
          setError("Could not load synced intervention data.");
          setRelease(null);
          setAttempt(null);
          setSupportAssignment(null);
          setStudentUploads([]);
          setStudentEvents([]);
          setRecoveryLoopSignal(null);
          setAcademicProfile(
            academicEnabled
              ? createDefaultAcademicProfile(subjectCode, studentCode)
              : null
          );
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
  }, [academicEnabled, studentCode, subjectCode]);

  useEffect(() => {
    if (!studentCode) {
      setShowFirstUseGuide(false);
      return;
    }
    setShowFirstUseGuide(
      !hasSeenStudentHint("dashboard-first-use", studentCode, subjectCode)
    );
  }, [studentCode, subjectCode]);

  const activeAssessmentId =
    release?.releasedAssessmentId ?? getDefaultAssessmentId(subjectCode);
  const activeAssessment =
    assessments.find((assessment) => assessment.id === activeAssessmentId) ??
    assessments[0];
  const score = attempt?.score ?? 0;
  const total = attempt?.total ?? activeAssessment.questions?.length ?? 0;
  const baseReadiness =
    attempt?.result?.percent ??
    (total > 0 ? Math.round((score / total) * 100) : 0);
  const adjustedReadiness = Math.max(
    0,
    Math.min(100, baseReadiness + (recoveryLoopSignal?.readinessDelta ?? 0))
  );
  const readiness = adjustedReadiness;
  const readinessBand = getReadinessBandFromPercent(adjustedReadiness);
  const readinessLabel = getReadinessLabel(
    readinessBand
  );
  const readinessGuidance = getReadinessPlainLanguage(
    readinessBand
  );
  const topLeaks = useMemo(
    () =>
      Object.entries(attempt?.leakCounts ?? {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3),
    [attempt]
  );
  const assignedSupportAssetIds = useMemo(
    () => supportAssignment?.assetIds ?? [],
    [supportAssignment]
  );
  const effectiveRecoveryAssetIds = useMemo(
    () =>
      Array.from(
        new Set([...(activeAssessment.remediationAssetIds ?? []), ...assignedSupportAssetIds])
      ),
    [activeAssessment.remediationAssetIds, assignedSupportAssetIds]
  );
  const supportNote = supportAssignment?.note?.trim() ?? "";
  const progressionDecision = useMemo(() => {
    if (!attempt?.submittedAt) {
      return {
        status: "pending",
        label: "Complete the active gate first",
        detail: "Progression remains blocked until the active gate is submitted.",
      };
    }

    if (baseReadiness >= 80 && topLeaks.length === 0) {
      return {
        status: "ready_for_release",
        label: "Ready for lecturer release review",
        detail:
          "Gate completion is stable with no dominant leaks. Recovery is optional, not required, before release review.",
      };
    }

    if (!recoveryLoopSignal) {
      return {
        status: "recovery_needed",
        label: "Recovery completion required",
        detail: "Complete a recovery cycle so progression is based on corrected leak behaviour.",
      };
    }

    if (adjustedReadiness >= 65 && recoveryLoopSignal.percent >= 60) {
      return {
        status: "ready_for_release",
        label: "Ready for lecturer release review",
        detail:
          "Current gate + recovery loop indicate controlled readiness for next gate release.",
      };
    }

    return {
      status: "hold_recovery",
      label: "Hold progression, continue recovery",
      detail:
        "Readiness is still unstable. Keep targeting dominant leaks before requesting the next gate.",
    };
  }, [adjustedReadiness, attempt?.submittedAt, baseReadiness, recoveryLoopSignal, topLeaks.length]);
  const courseworkSummary = useMemo(
    () => (academicProfile ? getCourseworkSummary(academicProfile) : null),
    [academicProfile]
  );
  const targetSummary = useMemo(
    () => (academicProfile ? getTargetSummary(academicProfile) : null),
    [academicProfile]
  );
  const weaknessAreas = useMemo(
    () => (academicProfile ? getWeaknessAreas(attempt?.leakCounts, academicProfile) : []),
    [academicProfile, attempt]
  );
  const mixedPaper = useMemo(
    () =>
      academicProfile
        ? curateMixedPaper(
            academicProfile.subjectCode,
            attempt?.leakCounts,
            academicProfile.desiredFinalMark
          )
        : [],
    [academicProfile, attempt]
  );
  const riskTag = useMemo(
    () =>
      academicProfile
        ? getRiskTag(academicProfile, attempt?.leakCounts)
        : ("watch" as const),
    [academicProfile, attempt]
  );
  const focusedLearningPath = useMemo(
    () => (academicProfile ? buildFocusedLearningPath(academicProfile, riskTag) : []),
    [academicProfile, riskTag]
  );
  const studentName = readStoredStudentName();
  const allocatedNumber = readStoredAllocatedNumber();
  const mobileLeakChips = topLeaks.length
    ? topLeaks.map(
        ([leak]) =>
          interventionLeakGuidance[leak as keyof typeof interventionLeakGuidance]?.title ??
          leak.replaceAll("_", " ")
      )
    : [readinessLabel, activeAssessment.code];
  const streak = useMemo(() => deriveStreakFromEvents(studentEvents), [studentEvents]);
  const badges = useMemo(
    () => deriveBadges(studentEvents, readiness, topLeaks.length),
    [readiness, studentEvents, topLeaks.length]
  );
  const studyPlan = useMemo(
    () => buildSevenDayPlan(topLeaks, progressionDecision.status, readiness),
    [progressionDecision.status, readiness, topLeaks]
  );
  const semesterMarksUploads = useMemo(
    () =>
      studentUploads
        .filter(
          (upload) =>
            upload.uploadKind === "semester_marks" ||
            upload.assessmentCode === "semester_marks"
        )
        .sort((left, right) => right.uploadedAt - left.uploadedAt),
    [studentUploads]
  );
  const correctionUploads = useMemo(
    () =>
      studentUploads
        .filter(
          (upload) =>
            upload.uploadKind === "semester_review" ||
            upload.assessmentCode === "task_1" ||
            upload.assessmentCode === "task_2" ||
            upload.assessmentCode === "task_3"
        )
        .sort((left, right) => right.uploadedAt - left.uploadedAt),
    [studentUploads]
  );
  const archiveUploads = useMemo(
    () =>
      studentUploads
        .filter((upload) => upload.uploadKind === "question_bank_archive")
        .sort((left, right) => right.uploadedAt - left.uploadedAt),
    [studentUploads]
  );
  const skillsUploads = useMemo(
    () =>
      studentUploads
        .filter(
          (upload) =>
            upload.assessmentCode === "file_management" ||
            upload.assessmentCode === "onenote_mastery"
        )
        .sort((left, right) => right.uploadedAt - left.uploadedAt),
    [studentUploads]
  );

  useEffect(() => {
    if (!studentCode) {
      return;
    }

    const eventKey = `${studentCode}::${subjectCode}::${activeAssessmentId}`;
    if (trackedDashboardEventKey.current === eventKey) {
      return;
    }

    trackedDashboardEventKey.current = eventKey;
    void trackStudentEvent({
      eventName: "dashboard_opened",
      subjectCode,
      assessmentId: activeAssessmentId,
      metadata: {
        hasSubmittedAttempt: Boolean(attempt?.submittedAt),
        topLeakCount: topLeaks.length,
        assignedSupportAssetCount: assignedSupportAssetIds.length,
        baseReadiness,
        adjustedReadiness,
      },
    });
  }, [
    activeAssessmentId,
    adjustedReadiness,
    assignedSupportAssetIds.length,
    attempt?.submittedAt,
    baseReadiness,
    studentCode,
    subjectCode,
    topLeaks.length,
  ]);

  const saveAcademicProfile = async () => {
    if (!academicProfile) {
      return;
    }

    setProfileSaving(true);
    setProfileMessage("");

    try {
      const saved = await saveProfile({
        ...academicProfile,
        updatedAt: Date.now(),
      });
      setAcademicProfile(saved.profile);
      setStorageMode(saved.storageMode ?? storageMode);
      setLastSyncAt(Date.now());
      setProfileMessage("Academic marks and target saved.");
    } catch (error) {
      if (error instanceof Error && error.message === STUDENT_ACCESS_REQUIRED) {
        window.location.href = `/students?subject=${subjectCode}`;
        return;
      }
      setProfileMessage("Could not save academic marks right now.");
    } finally {
      setProfileSaving(false);
    }
  };

  const dismissFirstUseGuide = () => {
    if (studentCode) {
      markStudentHintSeen("dashboard-first-use", studentCode, subjectCode);
    }
    setShowFirstUseGuide(false);
  };

  const resumeActions = useMemo<ResumeAction[]>(() => {
    if (!attempt?.submittedAt) {
      return [
        { label: `Resume ${activeAssessment.code}`, href: `/exam?subject=${subjectCode}` },
        { label: "Verify profile", href: `/students?subject=${subjectCode}` },
      ];
    }

    if (progressionDecision.status === "ready_for_release") {
      return [
        { label: "Review completed gate", href: `/exam?subject=${subjectCode}` },
        { label: "Open support pack", href: `/practice/support?subject=${subjectCode}` },
      ];
    }

    return [
      { label: "Continue recovery", href: `/practice?subject=${subjectCode}` },
      { label: "Open support pack", href: `/practice/support?subject=${subjectCode}` },
      { label: "Review gate result", href: `/exam?subject=${subjectCode}` },
    ];
  }, [activeAssessment.code, attempt?.submittedAt, progressionDecision.status, subjectCode]);

  return (
    <div className="mx-auto mt-6 max-w-6xl p-4 sm:p-8">
      {!studentCode ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-3 text-2xl font-bold text-slate-900 dark:text-white">
            Student identity required
          </h2>
          <p className="mb-6 text-slate-600 dark:text-slate-400">
            Open Student Access first, choose the correct subject, and lock the
            student identity on this device before loading the dashboard.
          </p>
          <Link
            href={{ pathname: "/students", query: { subject: subjectCode } }}
            className="inline-flex rounded-lg bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700"
          >
            Open Student Access
          </Link>
        </div>
      ) : (
        <>
          <LearnerProgressRibbon
            items={[
              { label: "Profile locked", state: "completed" },
              {
                label: "Active gate",
                state: attempt?.submittedAt ? "completed" : "active",
              },
              {
                label: "Recovery",
                state: recoveryLoopSignal
                  ? "completed"
                  : attempt?.submittedAt && topLeaks.length > 0
                    ? "active"
                    : "pending",
              },
              {
                label: "Next release",
                state:
                  progressionDecision.status === "ready_for_release"
                    ? "active"
                    : "pending",
              },
            ]}
          />

          <StudentActionRail
            title={`${subject.title} Dashboard`}
            studentName={studentName || studentCode}
            allocatedNumber={allocatedNumber}
            summary={
              attempt?.submittedAt
                ? `Current readiness signal: ${readiness}% (${readinessLabel}). ${progressionDecision.detail} ${readinessGuidance}`
                : `No locked result exists for ${activeAssessment.code} yet. Start the active gate first, then return here for leak-led correction.`
            }
            statusLabel="Readiness Signal"
            statusValue={`${readiness}% • ${readinessLabel}`}
            focusTitle={topLeaks.length > 0 ? "Top 3 Leaks" : "Current Gate"}
            focusItems={
              topLeaks.length > 0
                ? topLeaks.map(
                    ([leak]) =>
                      interventionLeakGuidance[
                        leak as keyof typeof interventionLeakGuidance
                      ]?.title ?? leak.replaceAll("_", " ")
                  )
                : [activeAssessment.code, activeAssessment.title]
            }
            primaryAction={{
              label: attempt?.submittedAt
                ? progressionDecision.status === "ready_for_release"
                  ? "Gate Complete"
                  : recoveryLoopSignal
                    ? "Open Recovery Support"
                    : "Open Recovery"
                : "Open Active Gate",
              href: attempt?.submittedAt
                ? progressionDecision.status === "ready_for_release"
                  ? `/exam?subject=${subjectCode}`
                  : recoveryLoopSignal
                    ? `/practice/support?subject=${subjectCode}`
                    : `/practice?subject=${subjectCode}`
                : `/exam?subject=${subjectCode}`,
            }}
            secondaryAction={{
              label: attempt?.submittedAt ? "View Active Gate" : "Change Student",
              href: attempt?.submittedAt
                ? `/exam?subject=${subjectCode}`
                : `/students?subject=${subjectCode}`,
            }}
          />

        <div className="mb-6 flex w-full flex-col gap-3">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
          <Link
            href={{ pathname: "/students", query: { subject: subjectCode } }}
            className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
          >
            Change or verify student identity
          </Link>
        </div>

          {showFirstUseGuide ? (
            <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
              <div className="text-xs font-bold uppercase tracking-[0.16em]">
                First-Time Guided Flow
              </div>
              <p className="mt-2">
                Follow this order: lock profile, complete active gate, review top leaks,
                run recovery, then request next release.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href={{ pathname: "/exam", query: { subject: subjectCode } }}
                  onClick={dismissFirstUseGuide}
                  className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  Start Guided Checklist
                </Link>
                <button
                  type="button"
                  onClick={dismissFirstUseGuide}
                  className="rounded-lg border border-blue-300 px-3 py-2 text-xs font-bold hover:bg-blue-100 dark:border-blue-700 dark:hover:bg-blue-900/30"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : null}

          <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
              Resume Next Action
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {resumeActions.map((action) => (
                <Link
                  key={action.label}
                  href={action.href}
                  className="rounded-full border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-800"
                >
                  {action.label}
                </Link>
              ))}
            </div>
          </div>

          {error ? <div className="mb-6 text-red-600">{error}</div> : null}
          {loading ? (
            <div className="mb-6 text-slate-500">
              Loading synced intervention state...
            </div>
          ) : null}
          {lastSyncAt ? (
            <div className="mb-6 text-xs font-medium text-slate-500">
              Last synced {new Date(lastSyncAt).toLocaleTimeString()}
            </div>
          ) : null}
          {storageMode === "memory" ? (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
              Temporary storage mode is active. Durable managed backend storage
              is not configured yet.
            </div>
          ) : null}

          <MobilePriorityPanel
            eyebrow="Mobile Priority"
            title={`${readinessLabel} • ${activeAssessment.code}`}
            summary={
              topLeaks.length > 0
                ? "Do not scroll through the full page first. Check the top leaks, then open recovery if the current gate is already complete."
                : "Start with the active gate status first. If no leak profile exists yet, complete the released gate before looking for recovery."
            }
            chips={mobileLeakChips}
            primaryLink={
              progressionDecision.status === "ready_for_release"
                ? { label: "Gate Complete", href: `/exam?subject=${subjectCode}` }
                : { label: "Open Recovery", href: `/practice?subject=${subjectCode}` }
            }
            secondaryLink={{ label: "Open Active Gate", href: `/exam?subject=${subjectCode}` }}
            jumpLinks={[
              { label: "Leak Report", href: "#dashboard-leaks" },
              { label: "Semester Module", href: "#dashboard-semester-module" },
              { label: "Recovery Entry", href: "#dashboard-recovery-entry" },
              { label: "Gate Assets", href: "#dashboard-gate-assets" },
            ]}
          />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-2">
              <div id="dashboard-overview" className="grid grid-cols-1 gap-4 sm:grid-cols-4">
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
                    {readinessGuidance}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {attempt?.submittedAt
                      ? "Saved from locked submission"
                      : "No completed submission for this gate"}
                  </p>
                  {attempt?.submittedAt ? (
                    <p className="mt-1 text-xs text-slate-500">
                      Completed {new Date(attempt.submittedAt).toLocaleString()} ({activeAssessment.code})
                    </p>
                  ) : null}
                  {attempt?.submittedAt ? (
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="mt-3 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-800"
                    >
                      Print learner summary
                    </button>
                  ) : null}
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h3 className="mb-1 text-sm font-medium text-slate-500">
                    Qualification
                  </h3>
                  <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    {courseworkSummary
                      ? courseworkSummary.qualifiesForExternal
                        ? "Qualified"
                        : "At Risk"
                      : "Next 2 Weeks"}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {courseworkSummary
                      ? `${courseworkSummary.securedWeight}% coursework mark against the 40% DHET entry threshold`
                      : "Qualification view applies to N5 and N6 once marks are loaded"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h3 className="mb-1 text-sm font-medium text-slate-500">
                    Progression
                  </h3>
                  <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                    {progressionDecision.label}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {progressionDecision.detail}
                  </p>
                  {recoveryLoopSignal ? (
                    <p className="mt-2 text-xs font-semibold text-blue-700 dark:text-blue-300">
                      Recovery loop {recoveryLoopSignal.percent}% ({recoveryLoopSignal.strong}
                      S/{recoveryLoopSignal.partial} P/{recoveryLoopSignal.weak} W)
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h3 className="text-sm font-medium text-slate-500">Learning Momentum</h3>
                  <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                    {streak} day streak
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Streak reflects consecutive days with locked gate submissions.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {badges.length ? (
                      badges.map((badge) => (
                        <span
                          key={badge}
                          className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                        >
                          {badge}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">Complete one full cycle to unlock badges.</span>
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h3 className="text-sm font-medium text-slate-500">7-Day Micro Plan</h3>
                  <ol className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    {studyPlan.map((item) => (
                      <li key={item} className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-zinc-950">
                        {item}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {academicEnabled && academicProfile && courseworkSummary && targetSummary ? (
                <ExpandableSection
                  title="Detailed Academic Mark Board"
                  description="This is a secondary planning area. Open it when you need the detailed coursework and target breakdown."
                >
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                        Academic Mark Board
                      </h2>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        N5 and N6 students track raw marks, converted coursework weight, the 40% exam-entry threshold, and the final mark target.
                      </p>
                    </div>
                    <div className="text-sm text-slate-500">
                      Coursework completed: {courseworkSummary.completedWeight}% of 100%
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 dark:border-zinc-800">
                          <th className="py-3 pr-4 font-medium">Assessment</th>
                          <th className="py-3 pr-4 font-medium">Raw Mark</th>
                          <th className="py-3 pr-4 font-medium">Converted Weight</th>
                          <th className="py-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courseworkSummary.tasks.map((task) => (
                          <tr
                            key={task.code}
                            className="border-b border-slate-100 dark:border-zinc-900"
                          >
                            <td className="py-4 pr-4">
                              <div className="font-medium text-slate-900 dark:text-white">
                                {task.title}
                              </div>
                              <div className="text-xs text-slate-500">
                                Weight {task.weightPercent}%
                              </div>
                            </td>
                            <td className="py-4 pr-4">
                              <input
                                type="number"
                                min={0}
                                max={task.rawTotal}
                                value={task.rawMark ?? ""}
                                onChange={(e) =>
                                  setAcademicProfile((current) =>
                                    current
                                      ? {
                                          ...current,
                                          rawMarks: {
                                            ...current.rawMarks,
                                            [task.code as keyof typeof current.rawMarks]:
                                              parseMarkValue(e.target.value),
                                          },
                                        }
                                      : current
                                  )
                                }
                                className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
                              />
                              <div className="mt-1 text-xs text-slate-500">
                                Out of {task.rawTotal}
                              </div>
                            </td>
                            <td className="py-4 pr-4 font-semibold text-slate-900 dark:text-white">
                              {task.convertedMark.toFixed(1)}%
                            </td>
                            <td className="py-4">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-bold ${
                                  task.status === "completed"
                                    ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                                    : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                                }`}
                              >
                                {task.status === "completed" ? "Completed" : "Pending"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-950">
                      <div className="text-sm text-slate-500">Coursework Total</div>
                      <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                        {courseworkSummary.securedWeight}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-950">
                      <div className="text-sm text-slate-500">Exam Entry</div>
                      <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                        {courseworkSummary.qualifiesForExternal ? "Qualified" : "Not Yet"}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Minimum 40% coursework required
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-950">
                      <div className="text-sm text-slate-500">Internal Exam Need</div>
                      <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                        {courseworkSummary.tasks.find((task) => task.code === "internal_exam")
                          ?.status === "pending"
                          ? `${courseworkSummary.marksNeededForQualification}%`
                          : "Written"}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Raw mark needed in task 3 to reach 40%, if still pending
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-5 dark:border-zinc-800">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Final Mark Target
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Set the mark the student wants after the external exam. The required external mark below assumes a 40% internal and 60% external final split.
                      </p>
                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="text-sm text-slate-600 dark:text-slate-400">
                          Desired final mark
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={academicProfile.desiredFinalMark ?? ""}
                            onChange={(e) =>
                              setAcademicProfile((current) =>
                                current
                                  ? {
                                      ...current,
                                      desiredFinalMark: parseMarkValue(e.target.value),
                                    }
                                  : current
                              )
                            }
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-100"
                          />
                        </label>
                        <label className="text-sm text-slate-600 dark:text-slate-400">
                          External exam mark
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={academicProfile.externalExamMark ?? ""}
                            onChange={(e) =>
                              setAcademicProfile((current) =>
                                current
                                  ? {
                                      ...current,
                                      externalExamMark: parseMarkValue(e.target.value),
                                    }
                                  : current
                              )
                            }
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-100"
                          />
                        </label>
                      </div>
                      <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                        <p>
                          Required external exam mark:{" "}
                          <strong className="text-slate-900 dark:text-white">
                            {targetSummary.requiredExternalExamMark === null
                              ? "Set a target first"
                              : `${targetSummary.requiredExternalExamMark}%`}
                          </strong>
                        </p>
                        <p>
                          Estimated final mark:{" "}
                          <strong className="text-slate-900 dark:text-white">
                            {targetSummary.assumedCurrentFinalMark === null
                              ? "Waiting for external result"
                              : `${targetSummary.assumedCurrentFinalMark}%`}
                          </strong>
                        </p>
                      </div>
                      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <button
                          onClick={saveAcademicProfile}
                          disabled={profileSaving}
                          className="rounded-lg bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          {profileSaving ? "Saving..." : "Save Academic Plan"}
                        </button>
                        {profileMessage ? (
                          <span className="text-sm text-slate-500">{profileMessage}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-5 dark:border-zinc-800">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Weak / Leak Areas
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        These are the places where marks are being lost most often right now.
                      </p>
                      <div className="mt-4 space-y-3">
                        {weaknessAreas.map((item) => (
                          <div
                            key={item.code}
                            className="rounded-lg bg-slate-50 px-4 py-3 dark:bg-zinc-950"
                          >
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {item.title}
                            </div>
                            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                              {item.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                </ExpandableSection>
              ) : null}

              <ExpandableSection
                title="Gate Release Sequence"
                description="This sequence map is a secondary orientation view. Open it when you need the full gate ladder, not when you only need the next action."
              >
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
                          <div>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {assessment.code}: {assessment.title}
                            </span>
                            {assessment.applicationLabel || assessment.mode ? (
                              <div className="mt-2 flex flex-wrap gap-2">
                                {assessment.applicationLabel ? (
                                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-700 dark:bg-zinc-950 dark:text-slate-300">
                                    {assessment.applicationLabel}
                                  </span>
                                ) : null}
                                {assessment.mode ? (
                                  <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                                    {assessment.mode}
                                  </span>
                                ) : null}
                                {assessment.masteryRole === "mastery_exam" ? (
                                  <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                                    final unlock
                                  </span>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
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
                        {assessment.examLens ? (
                          <p className="mb-2 text-xs text-slate-500">
                            Lens: {assessment.examLens}
                          </p>
                        ) : null}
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
              </ExpandableSection>

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
                  Active Gate Focus
                </h2>
                <p className="mb-4 text-slate-600 dark:text-slate-400">
                  {activeAssessment.target}
                </p>
                {activeAssessment.sourceRationale ? (
                  <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
                    {activeAssessment.sourceRationale}
                  </div>
                ) : null}
                {activeAssessment.examScopeLabel || activeAssessment.applicationLabel ? (
                  <div className="mb-4 flex flex-wrap gap-2">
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
                  </div>
                ) : null}
                {activeAssessment.examLens ? (
                  <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-300">
                    {activeAssessment.examLens}
                  </div>
                ) : null}
                {activeAssessment.descriptors?.length ? (
                  <div className="mb-4">
                    <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Exam Scope
                    </div>
                    <div className="space-y-2">
                      {activeAssessment.descriptors.map((item) => (
                        <div
                          key={item}
                          className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:bg-zinc-950 dark:text-slate-300"
                        >
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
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

              <div id="dashboard-gate-assets">
                <ExpandableSection
                  title="Gate Sources and Support"
                  description="Open this only when you need archive evidence, mapped source packs, or lecturer support material for the active gate."
                >
                  <SupportDetailPanel
                    title="Support and Lecturer Rationale"
                    description="These source and evidence panels justify the gate design and support lecturer intervention. Students only need them when extra context is necessary."
                  >
                    <AssetCollection
                      title="Gate Source Pack"
                      description="These are the archive sources now mapped directly to the active gate."
                      assetIds={activeAssessment.sourceAssetIds ?? []}
                      emptyMessage="This gate still needs archive-backed source mapping."
                    />

                    <EvidenceCollection
                      title="Extracted Gate Evidence"
                      description="These extracted paper, memo, guide, or lab patterns are the direct basis for the active gate."
                      evidenceIds={activeAssessment.extractedEvidenceIds ?? []}
                      emptyMessage="No extracted evidence has been attached to this gate yet."
                    />

                    <AssetCollection
                      title="Assigned Recovery Assets"
                      description="These linked labs and guides are the next correction path before another timed attempt."
                      assetIds={effectiveRecoveryAssetIds}
                      emptyMessage="No recovery assets have been assigned to this gate yet."
                    />
                  </SupportDetailPanel>
                </ExpandableSection>
              </div>

              <div id="dashboard-semester-module">
                <ExpandableSection
                  title="Semester Task Review and Correction Module"
                  description="Open this after your gate result. Use it to correct task work with lecturer material before reattempting."
                >
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                      <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-slate-600 dark:text-slate-300">
                        Semester Marks
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Confirm your current semester standing before starting corrections.
                      </p>
                      <div className="mt-3 space-y-2">
                        {semesterMarksUploads.length ? (
                          semesterMarksUploads.map((upload) => (
                            <a
                              key={upload.id}
                              href={`/api/intervention/student-uploads/${upload.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-900"
                            >
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {upload.originalFileName}
                              </div>
                              <div className="mt-1 text-xs text-slate-500">
                                {new Date(upload.uploadedAt).toLocaleString()}
                              </div>
                            </a>
                          ))
                        ) : (
                          <div className="rounded-lg border border-dashed border-slate-300 px-3 py-3 text-xs text-slate-500 dark:border-zinc-700">
                            Semester marks are not uploaded yet.
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                      <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-slate-600 dark:text-slate-300">
                        Task 1-3 Corrections
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Lecturer correction packs show why each task was assigned, how it links to exam marks, and how to fix method gaps.
                      </p>
                      <div className="mt-3 space-y-2">
                        {correctionUploads.length ? (
                          correctionUploads.map((upload) => (
                            <a
                              key={upload.id}
                              href={`/api/intervention/student-uploads/${upload.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-900"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="font-semibold text-slate-900 dark:text-white">
                                  {upload.originalFileName}
                                </div>
                                <span className="rounded-full bg-slate-200 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-700 dark:bg-zinc-800 dark:text-slate-300">
                                  {formatAssessmentCodeLabel(upload.assessmentCode)}
                                </span>
                              </div>
                              <div className="mt-1 text-xs text-slate-500">
                                {formatUploadKindLabel(upload.uploadKind)} - {new Date(upload.uploadedAt).toLocaleString()}
                              </div>
                              {upload.note ? (
                                <div className="mt-2 rounded bg-white px-2 py-2 text-xs text-slate-600 dark:bg-zinc-900 dark:text-slate-300">
                                  {upload.note}
                                </div>
                              ) : null}
                            </a>
                          ))
                        ) : (
                          <div className="rounded-lg border border-dashed border-slate-300 px-3 py-3 text-xs text-slate-500 dark:border-zinc-700">
                            No correction resources uploaded yet for tasks 1 to 3.
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                      <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-slate-600 dark:text-slate-300">
                        Question Bank and Archive
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Use this archive after core correction work. It explains why old tasks were given and what exam mastery each one builds.
                      </p>
                      <div className="mt-3 space-y-2">
                        {archiveUploads.length ? (
                          archiveUploads.map((upload) => (
                            <a
                              key={upload.id}
                              href={`/api/intervention/student-uploads/${upload.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-900"
                            >
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {upload.originalFileName}
                              </div>
                              <div className="mt-1 text-xs text-slate-500">
                                {new Date(upload.uploadedAt).toLocaleString()}
                              </div>
                            </a>
                          ))
                        ) : (
                          <div className="rounded-lg border border-dashed border-slate-300 px-3 py-3 text-xs text-slate-500 dark:border-zinc-700">
                            No question-bank/archive material uploaded yet.
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                      <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-slate-600 dark:text-slate-300">
                        File Management and OneNote Mastery
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        Complete these drills to fix execution gaps in file handling, screenshots, and structured note-taking.
                      </p>
                      <div className="mt-3 space-y-2">
                        {skillsUploads.length ? (
                          skillsUploads.map((upload) => (
                            <a
                              key={upload.id}
                              href={`/api/intervention/student-uploads/${upload.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-900"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="font-semibold text-slate-900 dark:text-white">
                                  {upload.originalFileName}
                                </div>
                                <span className="rounded-full bg-slate-200 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-700 dark:bg-zinc-800 dark:text-slate-300">
                                  {formatAssessmentCodeLabel(upload.assessmentCode)}
                                </span>
                              </div>
                            </a>
                          ))
                        ) : (
                          <div className="rounded-lg border border-dashed border-slate-300 px-3 py-3 text-xs text-slate-500 dark:border-zinc-700">
                            No file management or OneNote drills uploaded yet.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </ExpandableSection>
              </div>

              <ExpandableSection
                title="Rubric Control Areas"
                description="This is a secondary marking reference. Open it when you want the full rubric lens behind the current gate."
              >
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
              </ExpandableSection>

              {attempt?.result?.rubricScores?.length ? (
                <ExpandableSection
                  title="Weighted Result Breakdown"
                  description="The detailed weighted scoring is secondary once you already know the readiness result and top leaks."
                >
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
                </ExpandableSection>
              ) : null}
            </div>

            <div className="space-y-8">
              <div id="dashboard-leaks" className="rounded-xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-800 dark:bg-amber-900/20">
                <h2 className="mb-2 text-xl font-bold text-amber-900 dark:text-amber-100">
                  Leak Report
                </h2>
                <p className="mb-6 text-sm text-amber-800 dark:text-amber-300">
                  This report shows the patterns behind the mark loss on the current gate.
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

              <ExpandableSection
                title="Test Conditions"
                description="This is a reference block for the gate rules. Open it if you need to confirm the controlled conditions again."
              >
                <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                  <p>Only the released gate is active.</p>
                  <p>The timer does not reset after start.</p>
                  <p>Students do not self-select another exercise.</p>
                  <p>
                    Critical deductions still reduce readiness even when some answers are correct.
                  </p>
                </div>
              </ExpandableSection>

              {attempt?.result?.deductions?.length ? (
                <ExpandableSection
                  title="Critical Deductions"
                  description="This is a deeper review layer. Open it when you need the exact deductions that dragged readiness down."
                >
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
                </ExpandableSection>
              ) : null}

              {academicEnabled && mixedPaper.length > 0 ? (
                <ExpandableSection
                  title="Curated Mixed Paper Reality Check"
                  description="Open this only when you need the larger mixed-paper view. It is secondary to the immediate leak report and recovery action."
                >
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
                    Curated Mixed Paper Reality Check
                  </h2>
                  <p className="mb-6 text-sm text-slate-600 dark:text-slate-400">
                    This blended paper is assembled from prior-paper style sections so the student can see whether the target mark is realistic under mixed conditions.
                  </p>
                  <div className="space-y-4">
                    {mixedPaper.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-slate-200 p-4 dark:border-zinc-800"
                      >
                        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {item.section}
                            </div>
                            <div className="text-xs text-slate-500">
                              {item.sourceLabel}
                            </div>
                          </div>
                          <div className="text-sm font-bold text-amber-600">
                            {item.marks} marks
                          </div>
                        </div>
                        <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">
                          {item.prompt}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">{item.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
                </ExpandableSection>
              ) : null}

              {assignedSupportAssetIds.length > 0 || supportNote ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
                  <div className="text-xs font-bold uppercase tracking-[0.18em]">
                    Lecturer Support Assignment
                  </div>
                  <p className="mt-2">
                    {assignedSupportAssetIds.length} support asset
                    {assignedSupportAssetIds.length === 1 ? "" : "s"} assigned for{" "}
                    {activeAssessment.code}.
                  </p>
                  {supportNote ? (
                    <p className="mt-3 rounded-lg border border-blue-200 bg-white px-3 py-3 text-sm text-blue-900 dark:border-blue-800 dark:bg-zinc-950 dark:text-blue-200">
                      {supportNote}
                    </p>
                  ) : null}
                  <Link
                    href={{ pathname: "/practice/support", query: { subject: subjectCode } }}
                    className="mt-4 inline-flex rounded-lg border border-blue-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-900 hover:bg-blue-100 dark:border-blue-700 dark:bg-zinc-950 dark:text-blue-200 dark:hover:bg-blue-950/40"
                  >
                    Open Assigned Support Pack
                  </Link>
                </div>
              ) : null}

              {academicEnabled ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-200">
                  <div className="text-xs font-bold uppercase tracking-[0.18em]">
                    Deep-End Risk Tag
                  </div>
                  <div className="mt-2 text-lg font-black uppercase">{riskTag}</div>
                  <p className="mt-2 text-xs">
                    Deep-end mode is active: guided support is secondary, independent solve comes first.
                  </p>
                  <div className="mt-3 space-y-2">
                    {focusedLearningPath.map((item) => (
                      <div
                        key={item}
                        className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs text-rose-900 dark:border-rose-900/40 dark:bg-zinc-950 dark:text-rose-200"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div
                id="dashboard-recovery-entry"
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
                  Recovery Entry Point
                </h2>
                <Link
                  href={{ pathname: "/practice", query: { subject: subjectCode } }}
                  className="block w-full rounded-lg border-2 border-slate-200 py-3 text-center font-medium text-slate-700 transition-colors hover:border-slate-300 dark:border-zinc-700 dark:text-slate-300 dark:hover:border-zinc-600"
                >
                  View Practice Tracks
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
