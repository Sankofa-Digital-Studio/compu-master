import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  listAttempts,
  listInterventionEvents,
  listReleases,
  listStudentProfiles,
  listStudentIdentities,
  listSupportAssignments,
} from "@/lib/interventionStore";
import {
  hasTeacherAccessFromCookie,
  TEACHER_ACCESS_COOKIE,
} from "@/lib/teacherAccess";
import { findAssessment, getSubjectDefinition } from "@/lib/interventionCatalog";
import { getRiskTag } from "@/lib/studentPerformance";
import { aggregateGestaltHealth } from "@/lib/gestaltCurriculum";

function toIsoDate(value: number) {
  return new Date(value).toISOString();
}

export async function GET() {
  const cookieStore = await cookies();
  const teacherAccess = await hasTeacherAccessFromCookie(
    cookieStore.get(TEACHER_ACCESS_COOKIE)?.value
  );

  if (!teacherAccess) {
    return NextResponse.json({ error: "teacher_access_required" }, { status: 401 });
  }

  const now = Date.now();
  const windowStart = now - 7 * 24 * 60 * 60 * 1000;
  const [attempts, identities, profiles, releases, supportAssignments, events] =
    await Promise.all([
      listAttempts(),
      listStudentIdentities(),
      listStudentProfiles(),
      listReleases(),
      listSupportAssignments(),
      listInterventionEvents({ limit: 400 }),
    ]);

  const submittedAttempts = attempts.filter((attempt) => Boolean(attempt.submittedAt));
  const weeklyAttempts = submittedAttempts.filter(
    (attempt) => (attempt.submittedAt ?? 0) >= windowStart
  );
  const weeklyEvents = events.filter((event) => event.createdAt >= windowStart);

  const readinessAverage =
    weeklyAttempts.length > 0
      ? Math.round(
          weeklyAttempts.reduce((sum, attempt) => {
            const percent =
              attempt.result?.percent ??
              (attempt.total ? Math.round(((attempt.score ?? 0) / attempt.total) * 100) : 0);
            return sum + percent;
          }, 0) / weeklyAttempts.length
        )
      : null;

  const criticalCount = weeklyAttempts.filter((attempt) => {
    const percent =
      attempt.result?.percent ??
      (attempt.total ? Math.round(((attempt.score ?? 0) / attempt.total) * 100) : 0);
    return attempt.result?.readinessBand === "critical" || percent <= 40;
  }).length;

  const leakTotals = weeklyAttempts.reduce<Record<string, number>>((acc, attempt) => {
    Object.entries(attempt.leakCounts ?? {}).forEach(([leak, count]) => {
      acc[leak] = (acc[leak] ?? 0) + count;
    });
    return acc;
  }, {});
  const topLeaks = Object.entries(leakTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const autoSupportEvents = weeklyEvents.filter(
    (event) => event.eventName === "support_auto_assigned"
  ).length;
  const recoveryCompleted = weeklyEvents.filter(
    (event) => event.eventName === "recovery_completed"
  ).length;

  // 1. Time-on-task ROI calculation
  let totalTimeMs = 0;
  const activeLearnerCodes = new Set<string>();
  for (const attempt of weeklyAttempts) {
    if (attempt.studentCode) activeLearnerCodes.add(attempt.studentCode);
    if (attempt.startedAt && attempt.submittedAt) {
      const elapsed = Math.max(0, attempt.submittedAt - attempt.startedAt);
      // Cap runaway timers at 4 hours per gate
      totalTimeMs += Math.min(elapsed, 4 * 60 * 60 * 1000);
    }
  }
  const totalGuidedLabHours = Math.round((totalTimeMs / (1000 * 60 * 60)) * 10) / 10;
  const averageTimePerGateMinutes =
    weeklyAttempts.length > 0
      ? Math.round((totalTimeMs / (weeklyAttempts.length * 1000 * 60)) * 10) / 10
      : 0;
  const activeLearnersInWindow = activeLearnerCodes.size;

  // 2. Learning Gain Calculation
  const attemptsByStudent = new Map<string, typeof submittedAttempts>();
  for (const attempt of submittedAttempts) {
    const key = `${attempt.subjectCode ?? "n5"}::${attempt.studentCode}`;
    const list = attemptsByStudent.get(key) ?? [];
    list.push(attempt);
    attemptsByStudent.set(key, list);
  }

  const learningGains: number[] = [];
  for (const list of attemptsByStudent.values()) {
    if (list.length >= 2) {
      list.sort((a, b) => (a.submittedAt ?? a.startedAt) - (b.submittedAt ?? b.startedAt));
      const first = list[0];
      const last = list[list.length - 1];
      const firstPercent =
        first.result?.percent ??
        (first.total ? Math.round(((first.score ?? 0) / first.total) * 100) : 0);
      const lastPercent =
        last.result?.percent ??
        (last.total ? Math.round(((last.score ?? 0) / last.total) * 100) : 0);
      learningGains.push(lastPercent - firstPercent);
    }
  }

  for (const event of events) {
    if (
      event.eventName === "recovery_completed" &&
      typeof event.metadata.readinessDelta === "number"
    ) {
      learningGains.push(event.metadata.readinessDelta);
    }
  }

  const averageLearningGainPercent =
    learningGains.length > 0
      ? Math.round((learningGains.reduce((sum, g) => sum + g, 0) / learningGains.length) * 10) / 10
      : null;

  // 3. Gestalt Competency Health Breakdown
  const gestaltHealth = aggregateGestaltHealth(
    weeklyAttempts.length > 0 ? weeklyAttempts : submittedAttempts
  );

  // 4. Learner Triage
  const learnerTriage = identities
    .map((identity) => {
      const latestAttempt = submittedAttempts
        .filter(
          (attempt) =>
            attempt.studentCode === identity.studentCode &&
            (attempt.subjectCode ?? "n5") === identity.subjectCode
        )
        .sort((a, b) => (b.submittedAt ?? b.updatedAt) - (a.submittedAt ?? a.updatedAt))[0];
      const profile = profiles.find(
        (candidate) =>
          candidate.studentCode === identity.studentCode &&
          candidate.subjectCode === identity.subjectCode
      );
      const percent =
        latestAttempt?.result?.percent ??
        (latestAttempt?.total
          ? Math.round(((latestAttempt.score ?? 0) / latestAttempt.total) * 100)
          : null);
      const risk =
        percent === null
          ? "watch"
          : profile
            ? getRiskTag(profile)
            : percent < 50
              ? "critical"
              : percent < 65
                ? "at_risk"
                : "watch";

      const assessmentMeta = latestAttempt
        ? findAssessment(identity.subjectCode, latestAttempt.assessmentId)
        : null;

      return {
        studentCode: identity.studentCode,
        subjectCode: identity.subjectCode,
        risk,
        percent,
        latestAssessmentId: latestAttempt?.assessmentId ?? null,
        sectionCode: assessmentMeta && "sectionCode" in assessmentMeta ? (assessmentMeta.sectionCode as string) : null,
        moduleId: assessmentMeta && "moduleId" in assessmentMeta ? (assessmentMeta.moduleId as string) : null,
        nextAction:
          assessmentMeta?.nextAction ??
          "Assign targeted recovery drill and request evidence-backed resubmission.",
      };
    })
    .sort((a, b) => {
      const rank = { critical: 0, at_risk: 1, watch: 2 };
      return rank[a.risk as keyof typeof rank] - rank[b.risk as keyof typeof rank];
    });

  // 5. Qualification Defense Rate (Defended against the 40% ICASS qualification line)
  const assessedLearners = learnerTriage.filter((item) => item.percent !== null);
  const defendedCount = assessedLearners.filter((item) => (item.percent ?? 0) >= 40).length;
  const qualificationDefenseRate =
    assessedLearners.length > 0
      ? Math.round((defendedCount / assessedLearners.length) * 100)
      : 100;

  // 6. Confidence vs Competence Gap (Dunning-Kruger diagnostic)
  const baselineEvents = events.filter(
    (event) => event.eventName === "readiness_map_baseline_recorded"
  );
  const baselineByStudent = new Map<string, number>();
  const confidenceScoreMap: Record<string, number> = {
    strong: 85,
    working: 65,
    unstable: 45,
    low: 25,
  };

  for (const bEvent of baselineEvents) {
    const values: number[] = [];
    for (const [key, val] of Object.entries(bEvent.metadata)) {
      if (typeof val === "string" && confidenceScoreMap[val] !== undefined) {
        values.push(confidenceScoreMap[val]);
      }
    }
    if (values.length > 0) {
      const avg = Math.round(values.reduce((s, v) => s + v, 0) / values.length);
      const key = `${bEvent.subjectCode ?? "n5"}::${bEvent.studentCode}`;
      baselineByStudent.set(key, avg);
    }
  }

  type OverconfidentEntry = {
    studentCode: string;
    subjectCode: string;
    baselineEstimate: number;
    actualScore: number;
    gap: number;
  };

  let calibratedCount = 0;
  let overconfidentCount = 0;
  let underconfidentCount = 0;
  const overconfidentAtRisk: OverconfidentEntry[] = [];

  for (const [key, baselineEst] of baselineByStudent.entries()) {
    const studentAttempts = attemptsByStudent.get(key);
    if (!studentAttempts || studentAttempts.length === 0) continue;
    const firstAttempt = studentAttempts[0];
    const actual =
      firstAttempt.result?.percent ??
      (firstAttempt.total
        ? Math.round(((firstAttempt.score ?? 0) / firstAttempt.total) * 100)
        : 0);

    const gap = baselineEst - actual;
    if (gap >= 20) {
      overconfidentCount++;
      const [subject, student] = key.split("::");
      overconfidentAtRisk.push({
        studentCode: student,
        subjectCode: subject,
        baselineEstimate: baselineEst,
        actualScore: actual,
        gap,
      });
    } else if (gap <= -15) {
      underconfidentCount++;
    } else {
      calibratedCount++;
    }
  }

  const confidenceGap = {
    evaluatedCount: baselineByStudent.size,
    calibratedCount,
    overconfidentCount,
    underconfidentCount,
    overconfidentAtRisk: overconfidentAtRisk.slice(0, 10),
  };

  const lines = [
    "# Weekly Intervention Operational & Efficacy Report",
    "",
    `Generated at: ${toIsoDate(now)}`,
    `Window: ${toIsoDate(windowStart)} to ${toIsoDate(now)}`,
    "",
    "## Institutional Value & Efficacy Justification",
    `- Total guided lab practice delivered: ${totalGuidedLabHours} hours`,
    `- Average time per completed gate: ${averageTimePerGateMinutes} minutes`,
    `- Cohort ICASS qualification defense rate: ${qualificationDefenseRate}% (${defendedCount}/${assessedLearners.length || 0} evaluated learners above 40%)`,
    `- Average learning gain delta: ${averageLearningGainPercent === null ? "Baseline established (single gate cohort)" : `+${averageLearningGainPercent}% uplift`}`,
    `- Active lab practitioners (7 days): ${activeLearnersInWindow} learners`,
    "",
    "## Gestalt Cross-Curricular Mastery Health",
    ...Object.values(gestaltHealth).map(
      (gh) =>
        `- ${gh.title}: ${gh.estimatedHealthScore}% health [${gh.status.toUpperCase()}] (${gh.leakRecurrences} leaks across cohort)`
    ),
    "",
    "## Diagnostic Calibration (Confidence vs Competence)",
    `- Learners with recorded readiness baseline: ${confidenceGap.evaluatedCount}`,
    `- Calibrated learners (accurate self-assessment): ${calibratedCount}`,
    `- Overconfident at-risk learners (gap >= 20%): ${overconfidentCount}`,
    `- Underconfident high-potential learners: ${underconfidentCount}`,
    ...(overconfidentAtRisk.length
      ? [
          "- Priority coaching needed (overconfident at-risk):",
          ...overconfidentAtRisk.slice(0, 5).map(
            (item) =>
              `  * ${item.studentCode} (${item.subjectCode.toUpperCase()}): Expected ${item.baselineEstimate}%, Scored ${item.actualScore}% (Gap: -${item.gap}%)`
          ),
        ]
      : ["- No critical overconfidence gaps detected."]),
    "",
    "## Executive Summary",
    `- Rostered learners: ${identities.length}`,
    `- Submitted gates (7 days): ${weeklyAttempts.length}`,
    `- Active releases: ${releases.length}`,
    `- Support assignments: ${supportAssignments.length}`,
    `- Weekly average readiness: ${readinessAverage === null ? "N/A" : `${readinessAverage}%`}`,
    `- Critical low-score submissions: ${criticalCount}`,
    `- Auto support prescriptions: ${autoSupportEvents}`,
    `- Recovery cycles completed: ${recoveryCompleted}`,
    "",
    "## Lecturer Triage (Risk + Module)",
    ...(learnerTriage.length
      ? learnerTriage.slice(0, 10).map(
          (entry) =>
            `- ${entry.studentCode} (${entry.subjectCode.toUpperCase()}): ${entry.risk} | ${entry.percent ?? "N/A"}% | section ${entry.sectionCode ?? "-"} | next: ${entry.nextAction}`
        )
      : ["- No learner triage records available."]),
    "",
    "## Dominant Leak Signals",
    ...(topLeaks.length
      ? topLeaks.map(
          ([leak, total]) => `- ${leak.replaceAll("_", " ")}: ${total} recurrence(s)`
        )
      : ["- No leak recurrences recorded in the window."]),
    "",
    "## Operational Notes",
    "- Report is system-generated from intervention attempts, events, releases, and support assignments.",
    "- Use this summary for institutional reporting, dean briefings, and weekly intervention reviews.",
  ];

  return NextResponse.json({
    generatedAt: now,
    windowStart,
    metrics: {
      rosteredLearners: identities.length,
      weeklySubmittedGates: weeklyAttempts.length,
      activeReleases: releases.length,
      supportAssignments: supportAssignments.length,
      readinessAverage,
      criticalCount,
      autoSupportEvents,
      recoveryCompleted,
      topLeaks: topLeaks.map(([leak, total]) => ({ leak, total })),
      learnerTriage,
      totalGuidedLabHours,
      averageTimePerGateMinutes,
      activeLearnersInWindow,
      averageLearningGainPercent,
      qualificationDefenseRate,
      gestaltHealth,
      confidenceGap,
    },
    markdown: lines.join("\n"),
  });
}
