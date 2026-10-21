"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import ExpandableSection from "@/components/ExpandableSection";
import LearningJourney from "@/components/LearningJourney";
import SankofaLoader from "@/components/SankofaLoader";
import MobilePriorityPanel from "@/components/MobilePriorityPanel";
import StudentHelpFab from "@/components/StudentHelpFab";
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
  recoverStudentAccessOrRedirect,
  writeStoredSubjectCode,
} from "@/lib/studentSession";
import { trackStudentEvent, syncReadinessMapBaseline } from "@/lib/studentEventClient";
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
import {
  getN5CurriculumCurrentFocus,
  getN5CurriculumTotals,
  n5PracticalCurriculum,
} from "@/lib/n5PracticalCurriculum";
import { evaluateN5AssessmentReadiness } from "@/lib/n5AssessmentReadiness";
import { getTopic1ModuleBySectionCode } from "@/lib/topic1Modules";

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
type ReadinessAccessRoute = "working" | "strong";
const STUDENT_ACCESS_REQUIRED = "student_access_required";
const THEORY_GLOSSARY: Record<string, string> = {
  THEORY_RECALL: "Recall definitions exactly and use exam language.",
  INSTRUCTION_CONTROL: "Decode verbs and constraints before answering.",
  TIME_DISCIPLINE: "Read, plan, execute, verify in strict order.",
  RIBBON_NAV: "Find the correct tool/tab before attempting a solution.",
};

function readStoredCode() {
  return readStoredStudentCode();
}

function readReadinessAccessRoute(subjectCode: SubjectCode): ReadinessAccessRoute | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(`readiness-access-route-${subjectCode}`);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as { route?: string };
    return parsed.route === "working" || parsed.route === "strong" ? parsed.route : null;
  } catch {
    return null;
  }
}

function clearReadinessAccessRoute(subjectCode: SubjectCode) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(`readiness-access-route-${subjectCode}`);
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
    "Day 6: Reattempt priority leak steps with no prompts.",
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
  const [readinessAccessRoute, setReadinessAccessRoute] =
    useState<ReadinessAccessRoute | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [retryQueued, setRetryQueued] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const trackedDashboardEventKey = useRef("");

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);
  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!studentCode) {
      setReadinessAccessRoute(null);
      return;
    }
    setReadinessAccessRoute(readReadinessAccessRoute(subjectCode));

    if (typeof window !== "undefined") {
      const syncKey = "readiness-map-synced-" + subjectCode;
      if (window.localStorage.getItem(syncKey) !== "true") {
        const rawSummary = window.localStorage.getItem("readiness-map-summary-" + subjectCode);
        if (rawSummary) {
          try {
            const parsed = JSON.parse(rawSummary);
            if (parsed && parsed.selections && typeof parsed.selections === "object") {
              void syncReadinessMapBaseline(subjectCode, studentCode, parsed.selections);
              window.localStorage.setItem(syncKey, "true");
            }
          } catch {
            // Keep baseline sync non-blocking
          }
        }
      }
    }
  }, [studentCode, subjectCode]);

  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      if (retryQueued) {
        setRetryQueued(false);
        setLastSyncAt(Date.now());
      }
    };
    const onOffline = () => setIsOffline(true);
    if (typeof navigator !== "undefined") {
      setIsOffline(!navigator.onLine);
    }
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [retryQueued]);

  useEffect(() => {
    if (!studentCode) {
      setLoading(false);
      setRelease(null);
      setAttempt(null);
      setSupportAssignment(null);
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
        const [supportData, eventsData] = await Promise.all([
          fetchSupportAssignments(subjectCode, releasedAssessmentId),
          fetchStudentEvents(subjectCode),
        ]);

        if (cancelled) {
          return;
        }

        setRelease(nextRelease);
        setAttempt(attemptData.attempt);
        setSupportAssignment(supportData.assignments[0] ?? null);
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
            await recoverStudentAccessOrRedirect(
              subjectCode,
              `${pathname}${window.location.search}`,
              { reloadOnRecovery: true }
            );
            return;
          }
          const reason =
            error instanceof Error ? error.message : "unknown_dashboard_sync_error";
          setError(
            reason === "Failed to load release"
              ? "Could not load release state. Please refresh and retry."
              : reason === "Failed to load attempt"
                ? "Could not load gate attempt data. Retry on a stable connection."
                : reason === "Failed to load profile"
                  ? "Could not load academic profile data. Core gate data may still be available."
                  : "Could not load synced intervention data."
          );
          setRelease(null);
          setAttempt(null);
          setSupportAssignment(null);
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
  }, [academicEnabled, pathname, studentCode, subjectCode]);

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
  const integrityHold = useMemo(() => {
    const scoped = studentEvents.filter(
      (event) => event.assessmentId === activeAssessmentId
    );
    const latestHold = scoped
      .filter(
        (event) =>
          event.eventName === "attempt_anomaly_flagged" ||
          event.eventName === "attempt_submit_blocked_integrity"
      )
      .sort((a, b) => b.createdAt - a.createdAt)[0];
    if (!latestHold) {
      return false;
    }
    const latestClear = scoped
      .filter((event) => event.eventName === "integrity_review_cleared")
      .sort((a, b) => b.createdAt - a.createdAt)[0];
    return !latestClear || latestClear.createdAt < latestHold.createdAt;
  }, [activeAssessmentId, studentEvents]);
  const assignedSupportAssetIds = useMemo(
    () => supportAssignment?.assetIds ?? [],
    [supportAssignment]
  );
  const supportNote = supportAssignment?.note?.trim() ?? "";
  const progressionDecision = useMemo(() => {
    if (integrityHold) {
      return {
        status: "integrity_review_hold",
        label: "Integrity review required",
        detail:
          "This gate has integrity-risk signals. Progression is blocked until lecturer review clears the attempt.",
      };
    }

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
  }, [
    adjustedReadiness,
    attempt?.submittedAt,
    baseReadiness,
    integrityHold,
    recoveryLoopSignal,
    topLeaks.length,
  ]);
  const courseworkSummary = useMemo(
    () => (academicProfile ? getCourseworkSummary(academicProfile) : null),
    [academicProfile]
  );
  const n5AssessmentReadiness = useMemo(
    () =>
      academicProfile?.subjectCode === "n5"
        ? evaluateN5AssessmentReadiness(academicProfile, attempt?.leakCounts)
        : null,
    [academicProfile, attempt?.leakCounts]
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
  const dashboardTasks = courseworkSummary?.tasks.length
    ? courseworkSummary.tasks.slice(0, 4).map((task) => ({
        code: task.code,
        title: task.shortTitle || task.title,
        detail: task.rawMark === null ? `Out of ${task.rawTotal} · awaiting mark` : `${task.rawMark} / ${task.rawTotal} · ${task.convertedMark.toFixed(1)}% weighted`,
        completed: task.status === "completed",
      }))
    : [
        {
          code: "active-gate",
          title: activeAssessment.title,
          detail: attempt?.submittedAt ? "Gate submitted · review your result" : "Ready now · complete the released gate",
          completed: Boolean(attempt?.submittedAt),
        },
        {
          code: "recovery",
          title: "Recovery and proof",
          detail: topLeaks.length ? `${topLeaks.length} priority leak${topLeaks.length === 1 ? "" : "s"} to address` : "Complete the gate to reveal your tailored recovery task",
          completed: Boolean(attempt?.submittedAt && topLeaks.length === 0),
        },
      ];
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
  const microCoach = useMemo(() => {
    if (integrityHold) return "Stop progression. Request lecturer integrity review before retry.";
    if (!attempt?.submittedAt) return "Start the active gate now. Do not open resources first.";
    if (progressionDecision.status === "ready_for_release") {
      return "You are release-ready. Review your gate once, then request next release.";
    }
    if (!recoveryLoopSignal) return "Complete one recovery cycle focused on your top leak.";
    return "Repeat recovery only on priority points, then recheck readiness.";
  }, [attempt?.submittedAt, integrityHold, progressionDecision.status, recoveryLoopSignal]);
  const recoveryChecklist = useMemo(() => {
    const items = [
      { label: "Complete active gate submission", done: Boolean(attempt?.submittedAt), mandatory: true },
      { label: "Generate leak profile from submitted gate", done: topLeaks.length > 0, mandatory: true },
      { label: "Complete one recovery cycle", done: Boolean(recoveryLoopSignal), mandatory: true },
      { label: "Reach stable recovery threshold (>=60%)", done: (recoveryLoopSignal?.percent ?? 0) >= 60, mandatory: false },
      { label: "Request next release only when ready", done: progressionDecision.status === "ready_for_release", mandatory: false },
    ];
    const completed = items.filter((item) => item.done).length;
    const mandatoryCompleted = items.filter((item) => item.mandatory && item.done).length;
    const mandatoryTotal = items.filter((item) => item.mandatory).length;
    return {
      items,
      completed,
      total: items.length,
      percent: Math.round((completed / items.length) * 100),
      mandatoryCompleted,
      mandatoryTotal,
    };
  }, [attempt?.submittedAt, progressionDecision.status, recoveryLoopSignal, topLeaks.length]);
  const hasSubmittedGate = Boolean(attempt?.submittedAt);
  const advancedResourceUnlocked = readiness >= 85;
  const lecturerReleasedResources = assignedSupportAssetIds.length > 0;
  const showStudentResources = lecturerReleasedResources || advancedResourceUnlocked;
  const showRecoveryEntry =
    hasSubmittedGate && progressionDecision.status !== "ready_for_release";
  const showLeakReport = hasSubmittedGate;
  const showAdvancedStudentPanels = advancedResourceUnlocked;
  const n5CurriculumFocus =
    subjectCode === "n5" ? getN5CurriculumCurrentFocus() : null;
  const n5CurriculumTotals =
    subjectCode === "n5" ? getN5CurriculumTotals() : null;
  const activeTopicModule = useMemo(
    () =>
      activeAssessment.sectionCode
        ? getTopic1ModuleBySectionCode(activeAssessment.sectionCode)
        : null,
    [activeAssessment.sectionCode]
  );
  const releasedTopicCard = useMemo(() => {
    if (activeAssessment.id === "gate-01b") {
      return {
        topic: "Topic 2",
        section: "1A",
        label: "Network types and coverage classification",
      };
    }
    if (activeAssessment.id === "gate-01b2") {
      return {
        topic: "Topic 2",
        section: "1B",
        label: "Network components and role classification",
      };
    }
    if (activeAssessment.moduleId?.startsWith("topic4-")) {
      return {
        topic: "Topic 4",
        section: activeAssessment.sectionCode ?? "-",
        label: "Internet applications and web generation module",
      };
    }
    return null;
  }, [activeAssessment.id, activeAssessment.moduleId, activeAssessment.sectionCode]);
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
        const recovered = await recoverStudentAccessOrRedirect(
          subjectCode,
          `${pathname}${window.location.search}`
        );
        if (recovered) {
          setProfileMessage("Secure student access was restored. Save again to sync these marks.");
        }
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

  const dismissReadinessAccessRoute = () => {
    clearReadinessAccessRoute(subjectCode);
    setReadinessAccessRoute(null);
  };

  const journeyStage = integrityHold || !attempt?.submittedAt
    ? "gate"
    : progressionDecision.status === "ready_for_release"
      ? "release"
      : recoveryLoopSignal
        ? "proof"
        : "recovery";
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
        {
          label: "Open assigned support",
          href: `/practice/support?subject=${subjectCode}&mode=support`,
        },
      ];
    }

    return [
      { label: "Continue recovery", href: `/practice?subject=${subjectCode}` },
      {
        label: "Open assigned support",
        href: `/practice/support?subject=${subjectCode}&mode=support`,
      },
      { label: "Review gate result", href: `/exam?subject=${subjectCode}` },
    ];
  }, [activeAssessment.code, attempt?.submittedAt, progressionDecision.status, subjectCode]);

  if (!hydrated) {
    return (
      <div className="mx-auto mt-12 w-full max-w-md px-4">
        <SankofaLoader compact label="Opening your dashboard" />
      </div>
    );
  }
  return (
    <div className="sankofa-dashboard mx-auto mt-6 max-w-6xl rounded-[2rem] p-4 sm:p-8">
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

          <section className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm dark:border-amber-900/40 dark:bg-amber-950/20">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">Locked learner profile</p>
            <h1 className="mt-2 text-2xl font-black text-slate-900 dark:text-white">Welcome back, {studentName || "learner"}.</h1>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">Your profile is securely locked on this device. Start with your next task, then continue the released gate.</p>
          </section>
          <div
            id="dashboard-home"
            className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm dark:border-emerald-900/40 dark:bg-emerald-950/20"
          >
            <div className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
              Topic 1 Action Card
            </div>
            <h2 className="mt-2 text-xl font-black text-slate-900 dark:text-white">
              Your current mission
            </h2>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">{microCoach}</p>
            <div className="mt-5">
              <LearningJourney activeStage={journeyStage} blocked={integrityHold || progressionDecision.status === "hold_recovery"} />
            </div>
            <ExpandableSection title="My Progress" description="Readiness, risk, and current section. Open it when you need the detail.">
            <div id="dashboard-marks" className="mt-4 grid gap-3 md:grid-cols-4">
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-3 dark:border-emerald-900/40 dark:bg-zinc-950">
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Authoritative Readiness</div>
                <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{readiness}%</div>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-3 dark:border-emerald-900/40 dark:bg-zinc-950">
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Risk Tag</div>
                <div className="mt-1 text-lg font-black uppercase text-slate-900 dark:text-white">{riskTag}</div>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-3 dark:border-emerald-900/40 dark:bg-zinc-950">
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Progress State</div>
                <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {activeAssessment.progressState ?? "Learning"}
                </div>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-3 dark:border-emerald-900/40 dark:bg-zinc-950">
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Section</div>
                <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {activeTopicModule?.sectionCode ?? activeAssessment.sectionCode ?? "-"}
                </div>
              </div>
            </div>
            </ExpandableSection>
            <p className="mt-4 text-sm text-slate-700 dark:text-slate-200">
              {activeAssessment.nextAction ??
                activeTopicModule?.nextAction ??
                "Continue the released gate and complete one focused recovery cycle."}
            </p>
            <div className="mt-4">
              <Link
                href={{ pathname: "/exam", query: { subject: subjectCode } }}
                className="inline-flex rounded-lg bg-emerald-700 px-4 py-2 text-sm font-black uppercase tracking-[0.12em] text-white hover:bg-emerald-800"
              >
                Continue Gate
              </Link>
            </div>
          </div>

          <section id="dashboard-tasks" className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm dark:border-amber-900/40 dark:bg-amber-950/20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">Focus queue</p>
                <h2 className="mt-2 text-xl font-black text-slate-900 dark:text-white">Your task list</h2>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">Complete the next unfinished item before moving to a new activity.</p>
              </div>
              <Link href={{ pathname: "/exam", query: { subject: subjectCode } }} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-100 dark:hover:bg-amber-900/30">
                Open current task
              </Link>
            </div>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2">
              {dashboardTasks.map((task) => (
                <li key={task.code} className="rounded-xl border border-amber-200 bg-white p-4 dark:border-amber-900/40 dark:bg-zinc-950">
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${task.completed ? "bg-emerald-600 text-white" : "bg-amber-500 text-slate-950"}`} aria-hidden="true">{task.completed ? "✓" : "→"}</span>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white">{task.title}</h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{task.detail}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200">
            {studentName || studentCode} • {allocatedNumber || "No access number"} •{" "}
            {integrityHold ? "Integrity Review Hold" : `${readiness}% ${readinessLabel}`}
          </div>
          <section className="mb-6">
            <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-slate-500">More learning tools</p>          <nav aria-label="Secondary learning tools" className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs font-bold uppercase tracking-[0.1em] text-slate-700 shadow-sm sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200">
            <a href="#dashboard-marks" className="rounded-md border border-slate-200 px-3 py-2 text-center dark:border-zinc-700">My Marks</a>
            {showRecoveryEntry ? (
              <a href="#dashboard-recovery-entry" className="rounded-md border border-slate-200 px-3 py-2 text-center dark:border-zinc-700">Recovery</a>
            ) : null}
            {showStudentResources ? (
              <a href="#dashboard-resources-menu" className="rounded-md border border-slate-200 px-3 py-2 text-center dark:border-zinc-700">Resources</a>
            ) : null}
          </nav>          </section>
          {n5CurriculumFocus && n5CurriculumTotals ? (
            <ExpandableSection title="N5 curriculum pathway" description="Class context and extension detail. Open this after you know your current mission.">
              <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900/40 dark:bg-amber-950/20">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div>
                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">
                    Sankofa N5 Practical Curriculum Pathway
                  </div>
                  <h2 className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
                    Curriculum Pathway: class teaches, LMS traces and remediates
                  </h2>
                  <p className="mt-2 max-w-3xl text-sm text-slate-700 dark:text-slate-300">
                    {n5PracticalCurriculum.examWindow.label}. Exact Computer Practice N5 date remains a verification milestone; planning uses the official Oct/Nov window until DHET confirms the subject timetable.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-white px-4 py-3 text-sm font-semibold text-amber-900 dark:border-amber-900/50 dark:bg-zinc-950 dark:text-amber-100">
                  {n5CurriculumTotals.weekCount} weeks · {n5CurriculumTotals.classCount} classes · {n5PracticalCurriculum.classModel.minutesPerClass} min each
                </div>
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-3">
                <div className="rounded-xl bg-white p-4 dark:bg-zinc-950">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Current class focus</div>
                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    Week {n5CurriculumFocus.week}, Class {n5CurriculumFocus.classNo}: {n5CurriculumFocus.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{n5CurriculumFocus.classFocus}</p>
                </div>
                <div className="rounded-xl bg-white p-4 dark:bg-zinc-950">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Reasoning and proof</div>
                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{n5CurriculumFocus.reasoningRequirement}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Proof task: {n5CurriculumFocus.proofTask}</p>
                </div>
                <div className="rounded-xl bg-white p-4 dark:bg-zinc-950">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">LMS extension and remediation</div>
                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{n5CurriculumFocus.lmsExtensionTask}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{n5CurriculumFocus.remediationRule}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Paper Formula Proof", "Paper Inspection", "Correction Theory", "PBQ Practical", "Timed Execution", "Evidence Upload"].map((label) => (
                  <span key={label} className="rounded-full border border-amber-200 bg-white px-3 py-1 text-xs font-bold text-amber-800 dark:border-amber-800 dark:bg-zinc-950 dark:text-amber-200">
                    {label}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-xs font-semibold text-slate-600 dark:text-slate-400">Skill-transfer target: {n5CurriculumFocus.n6TransferLink}</p>
              </section>
            </ExpandableSection>
          ) : null}
          {integrityHold ? (
            <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-4 text-sm text-red-900 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200">
              <div className="text-xs font-black uppercase tracking-[0.16em]">
                Integrity Review Hold
              </div>
              <p className="mt-2">
                This attempt is under integrity review due to suspicious timing or answer-coverage signals.
                Progression and release are blocked until lecturer clearance.
              </p>
              <p className="mt-2 text-xs">
                Next step: notify the lecturer and request integrity clearance. Expected response SLA is within 24 hours.
              </p>
            </div>
          ) : null}
          {isOffline ? (
            <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
              <div className="text-xs font-black uppercase tracking-[0.16em]">Offline Mode</div>
              <p className="mt-2">
                Connection is unstable. Actions may fail to sync. Keep working, then retry sync when online.
              </p>
              <button
                type="button"
                onClick={() => setRetryQueued(true)}
                className="mt-3 rounded-lg border border-amber-300 px-3 py-2 text-xs font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900/30"
              >
                Queue Retry
              </button>
              {retryQueued ? <div className="mt-2 text-xs">Retry queued for reconnect.</div> : null}
            </div>
          ) : null}
          {readinessAccessRoute ? (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
              <div className="max-w-md rounded-3xl border border-emerald-300 bg-emerald-50 px-5 py-5 text-sm text-emerald-950 shadow-2xl dark:border-emerald-900/40 dark:bg-emerald-950 dark:text-emerald-100">
              <div className="text-xs font-black uppercase tracking-[0.16em]">
                Readiness Route Selected
              </div>
              <p className="mt-2">
                {readinessAccessRoute === "working"
                  ? "You selected the Working route. Your next curated step is a mastery assessment designed to move current 70-85% performance toward the 85% target."
                  : "You selected the Strong route. Your next curated step is three topic-linked exam papers from the question bank to confirm readiness under exam conditions."}
              </p>
              <button
                type="button"
                onClick={dismissReadinessAccessRoute}
                className="mt-3 rounded-lg border border-emerald-300 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] hover:bg-emerald-100 dark:border-emerald-700 dark:hover:bg-emerald-900/30"
              >
                Continue
              </button>
              </div>
            </div>
          ) : null}
          {releasedTopicCard ? (
            <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 px-4 py-4 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
              <div className="text-xs font-black uppercase tracking-[0.16em]">Released Topic Module</div>
              <div className="mt-2 font-semibold">
                {releasedTopicCard.topic} {releasedTopicCard.section}: {releasedTopicCard.label}
              </div>
            </div>
          ) : null}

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
                  Do Not Show Again
                </button>
              </div>
            </div>
          ) : null}
          {hasSubmittedGate ? (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-black uppercase tracking-[0.16em]">
                Recovery Checklist Progress
              </div>
              <div className="text-xs font-semibold">
                {recoveryChecklist.completed}/{recoveryChecklist.total} ({recoveryChecklist.percent}%)
              </div>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-amber-200/70 dark:bg-amber-900/40">
              <div
                className="h-2 rounded-full bg-amber-600"
                style={{ width: `${recoveryChecklist.percent}%` }}
              />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {recoveryChecklist.items.map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs dark:border-amber-900/40 dark:bg-zinc-950"
                >
                  <span className="font-semibold">{item.done ? "Done" : "Pending"}</span>{" "}
                  • {item.label}
                  {item.mandatory ? " (mandatory)" : " (optional)"}
                </div>
              ))}
            </div>
          </div>
          ) : null}

          <ExpandableSection
            title="More details"
            description="Secondary module detail, evidence checklist, and quick actions."
          >
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <span className="font-semibold">Module:</span>{" "}
                {activeTopicModule?.title ?? activeAssessment.title}
              </div>
              <div>
                <span className="font-semibold">Required evidence:</span>{" "}
                {(activeAssessment.evidenceRequired ?? activeTopicModule?.evidenceRequired ?? []).join(", ") || "None listed"}
              </div>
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
          </ExpandableSection>
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
            Next action coach: {microCoach}
          </div>
          {topLeaks.length ? (
            <div className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-4 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
                Theory Glossary (Based On Current Leaks)
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {topLeaks.slice(0, 3).map(([leak]) => (
                  <div
                    key={`glossary-${leak}`}
                    className="rounded-full border border-slate-300 px-3 py-1 text-[11px] dark:border-zinc-700"
                    title={THEORY_GLOSSARY[leak] ?? "Use instruction + concept explanation"}
                  >
                    {(interventionLeakGuidance[leak as keyof typeof interventionLeakGuidance]?.title ??
                      leak.replaceAll("_", " "))}:
                    {" "}
                    {THEORY_GLOSSARY[leak] ?? "Use precise definition and scenario-based justification."}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {error ? <div className="mb-6 text-red-600">{error}</div> : null}
          {loading ? (
            <div className="mb-6" role="status" aria-live="polite">
              <div className="animate-pulse space-y-3">
                <div className="h-5 w-56 rounded bg-slate-200 dark:bg-zinc-800" />
                <div className="h-16 w-full rounded bg-slate-200 dark:bg-zinc-800" />
              </div>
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
            jumpLinks={[
              ...(showLeakReport ? [{ label: "Leak Report", href: "#dashboard-leaks" }] : []),
              { label: "Marks", href: "#dashboard-marks-priority" },
              ...(showStudentResources ? [{ label: "Resources", href: "#dashboard-resources-menu" }] : []),
              ...(showRecoveryEntry ? [{ label: "Recovery Entry", href: "#dashboard-recovery-entry" }] : []),
            ]}
          />

          {loading ? (
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900" role="status" aria-live="polite">
              <div className="animate-pulse space-y-2">
                <div className="h-4 w-48 rounded bg-slate-200 dark:bg-zinc-800" />
                <div className="h-4 w-72 rounded bg-slate-200 dark:bg-zinc-800" />
              </div>
            </div>
          ) : null}

          {academicEnabled && academicProfile && n5AssessmentReadiness ? (
            <div
              id="dashboard-n5-assessment-readiness"
              className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm dark:border-amber-900/40 dark:bg-amber-950/20"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black text-amber-950 dark:text-amber-100">
                    Bundle 5 Assessment Readiness
                  </h2>
                  <p className="mt-1 text-sm text-amber-900 dark:text-amber-200">
                    40% DHET internal threshold: Assignment 20%, Test 1 30%, Internal Exam 50%.
                  </p>
                </div>
                <div className="rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-amber-900 dark:bg-zinc-950 dark:text-amber-100">
                  {n5AssessmentReadiness.label}
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-lg bg-white p-4 dark:bg-zinc-950">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Secured
                  </div>
                  <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                    {n5AssessmentReadiness.securedWeight}%
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Confirmed internal coursework weighting.
                  </p>
                </div>
                <div className="rounded-lg bg-white p-4 dark:bg-zinc-950">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Internal exam need
                  </div>
                  <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                    {n5AssessmentReadiness.internalExamPending
                      ? `${n5AssessmentReadiness.marksNeededInInternalExam}%`
                      : "Written"}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Raw internal exam mark needed to reach exam-entry threshold.
                  </p>
                </div>
                <div className="rounded-lg bg-white p-4 dark:bg-zinc-950">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Next intervention route
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {n5AssessmentReadiness.interventionRoute}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-amber-900 dark:text-amber-200">
                {n5AssessmentReadiness.interventionReason}
              </p>
            </div>
          ) : null}
          {academicEnabled && academicProfile && courseworkSummary ? (
            <div
              id="dashboard-marks-priority"
              className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm dark:border-emerald-900/40 dark:bg-emerald-950/20"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-black text-emerald-900 dark:text-emerald-200">
                  Priority Marks Snapshot
                </h2>
                <div className="rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-emerald-900 dark:bg-zinc-950 dark:text-emerald-200">
                  Total {courseworkSummary.securedWeight}%
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-4">
                {courseworkSummary.tasks
                  .filter((task) => task.category === "coursework")
                  .map((task) => (
                    <div
                      key={task.code}
                      className="rounded-lg border border-emerald-200 bg-white p-4 dark:border-emerald-900/40 dark:bg-zinc-950"
                    >
                      <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                        {task.shortTitle}
                      </div>
                      <div className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                        Raw:{" "}
                        <span className="font-bold">
                          {task.rawMark ?? "-"} / {task.rawTotal}
                        </span>
                      </div>
                      <div className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                        Weight: <span className="font-bold">{task.convertedMark.toFixed(1)}%</span>
                      </div>
                    </div>
                  ))}
              </div>
              <div className="mt-4 text-sm text-emerald-900 dark:text-emerald-200">
                Qualification status:{" "}
                <span className="font-bold">
                  {courseworkSummary.qualifiesForExternal ? "Qualified" : "At Risk"}
                </span>{" "}
                (minimum 40% required).
              </div>
            </div>
          ) : null}

          <div id="dashboard-gate" className="grid grid-cols-1 gap-8 lg:grid-cols-3">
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
                    Diagnostic Readiness (Secondary)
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
                      S/{recoveryLoopSignal.partial} P/{recoveryLoopSignal.weak} support)
                    </p>
                  ) : null}
                </div>
              </div>

              <details className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
                <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.14em] text-slate-700 dark:text-slate-200">
                  Secondary insights
                </summary>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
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
              </details>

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
                        Priority / Leak Areas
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
                    not yet loaded. Lecturer release is ahead of implementation.
                  </div>
                ) : null}
              </div>

              {showStudentResources ? (
              <div id="dashboard-resources-menu" className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Released Resources
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {advancedResourceUnlocked
                    ? "Advanced resources are open because your readiness is at least 85%."
                    : "These resources were released by the lecturer for this learner."}
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Link
                    href={{
                      pathname: "/practice/support",
                      query: { subject: subjectCode, mode: "resources" },
                    }}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-200 dark:hover:bg-zinc-900"
                  >
                    Open Resources and Assets{" "}
                    <span className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-amber-900">
                      {assignedSupportAssetIds.length + (activeAssessment.sourceAssetIds?.length ?? 0)} items
                    </span>
                  </Link>
                  <Link
                    href={{ pathname: "/guide", query: { subject: subjectCode } }}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-200 dark:hover:bg-zinc-900"
                  >
                    Open Student Guide{" "}
                    <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-slate-700">
                      docs
                    </span>
                  </Link>
                </div>
              </div>
              ) : null}

              {showAdvancedStudentPanels ? (
              <ExpandableSection
                title="Rubric Control Areas"
                description="Unlocked for strong readiness. Open it when you want the full rubric lens behind the current gate."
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
              ) : null}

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
              {showLeakReport ? (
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
                            "Lecturer review should define the next targeted remediation task."}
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
              ) : null}

              {progressionDecision.status !== "ready_for_release" ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200">
                  <div className="text-xs font-bold uppercase tracking-[0.16em]">
                    Why Progression Is Blocked
                  </div>
                  <div className="mt-2 font-semibold">{progressionDecision.label}</div>
                  <p className="mt-2">{progressionDecision.detail}</p>
                  <ul className="mt-3 list-disc pl-5 text-xs">
                    {!attempt?.submittedAt ? <li>Submit the active gate first.</li> : null}
                    {attempt?.submittedAt && topLeaks.length > 0 && !recoveryLoopSignal ? (
                      <li>Complete one full recovery cycle linked to current top leaks.</li>
                    ) : null}
                    {recoveryLoopSignal && adjustedReadiness < 65 ? (
                      <li>Raise adjusted readiness to at least 65% before release request.</li>
                    ) : null}
                  </ul>
                </div>
              ) : null}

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

              {academicEnabled && showAdvancedStudentPanels && mixedPaper.length > 0 ? (
                <ExpandableSection
                  title="Curated Mixed Paper Reality Check"
                  description="Unlocked for learners averaging at least 85%. Otherwise lecturers release this from the resource side when appropriate."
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
                    href={{
                      pathname: "/practice/support",
                      query: { subject: subjectCode, mode: "support" },
                    }}
                    className="mt-4 inline-flex rounded-lg border border-blue-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-900 hover:bg-blue-100 dark:border-blue-700 dark:bg-zinc-950 dark:text-blue-200 dark:hover:bg-blue-950/40"
                  >
                    Open Assigned Support Interventions
                  </Link>
                </div>
              ) : null}

              {academicEnabled && showAdvancedStudentPanels ? (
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

              {showRecoveryEntry ? (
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
              ) : null}
            </div>
          </div>
        </>
      )}
      <StudentHelpFab subjectCode={subjectCode} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 w-full max-w-md p-6"><SankofaLoader compact label="Opening your dashboard" /></div>}>
      <DashboardPageContent />
    </Suspense>
  );
}
