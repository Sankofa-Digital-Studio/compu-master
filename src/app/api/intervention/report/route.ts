import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  listAttempts,
  listInterventionEvents,
  listReleases,
  listStudentIdentities,
  listSupportAssignments,
} from "@/lib/interventionStore";
import {
  hasTeacherAccessFromCookie,
  TEACHER_ACCESS_COOKIE,
} from "@/lib/teacherAccess";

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
  const [attempts, identities, releases, supportAssignments, events] = await Promise.all([
    listAttempts(),
    listStudentIdentities(),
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
    },
    markdown: lines.join("\n"),
  });
}
