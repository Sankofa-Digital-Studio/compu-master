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
import { getSubjectDefinition } from "@/lib/interventionCatalog";
import { getRiskTag } from "@/lib/studentPerformance";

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
  const n5Definition = getSubjectDefinition("n5");
  const n5Assessments = new Map(
    n5Definition.assessments.map((assessment) => [assessment.id, assessment])
  );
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
      const assessmentMeta =
        latestAttempt && (latestAttempt.subjectCode ?? "n5") === "n5"
          ? n5Assessments.get(latestAttempt.assessmentId)
          : null;
      return {
        studentCode: identity.studentCode,
        subjectCode: identity.subjectCode,
        risk,
        percent,
        latestAssessmentId: latestAttempt?.assessmentId ?? null,
        sectionCode: assessmentMeta?.sectionCode ?? null,
        moduleId: assessmentMeta?.moduleId ?? null,
        nextAction:
          assessmentMeta?.nextAction ??
          "Assign targeted recovery drill and request evidence-backed resubmission.",
      };
    })
    .sort((a, b) => {
      const rank = { critical: 0, at_risk: 1, watch: 2 };
      return rank[a.risk as keyof typeof rank] - rank[b.risk as keyof typeof rank];
    });

  const lines = [
    "# Weekly Intervention Operational Report",
    "",
    `Generated at: ${toIsoDate(now)}`,
    `Window: ${toIsoDate(windowStart)} to ${toIsoDate(now)}`,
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
    "- Use this summary for lecturer planning, stakeholder updates, and weekly intervention review.",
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
    },
    markdown: lines.join("\n"),
  });
}
