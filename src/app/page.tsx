"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  getSubjectCatalog,
} from "@/lib/interventionCatalog";
import {
  buildStudentAccessHref,
  ensureStudentServerSession,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCodeOptional,
  subscribeToStudentSession,
  writeStoredSubjectCode,
} from "@/lib/studentSession";
import type { SubjectCode } from "@/lib/interventionAttempt";

type ConfidenceBand = "low" | "unstable" | "working" | "strong";

type StreamSection = {
  id: string;
  title: string;
  focus: string;
  support: string;
  paperLabel: string;
};

const streamBlueprints: Record<
  SubjectCode,
  {
    title: string;
    mantra: string;
    urgency: string;
    streamNote: string;
    sections: StreamSection[];
  }
> = {
  cat: {
    title: "CAT Grade 12",
    mantra: "Go back, fetch strength, then move with control.",
    urgency:
      "This is the correction phase. CAT cannot be left to luck, half-finished practice, or uncertain interpretation. Each application must now become deliberate and independent.",
    streamNote:
      "Paper 1 is practical control across Word, Excel, Access, PowerPoint, HTML, screenshots, and file handling. Paper 2 is theory and decision-making.",
    sections: [
      {
        id: "cat-paper1-apps",
        title: "Paper 1: Word, Excel, Access, PowerPoint, HTML",
        focus: "Application-specific drills before cross-application practical combinations.",
        support: "Low confidence adds more application drills before the full practical combination unlocks.",
        paperLabel: "Practical",
      },
      {
        id: "cat-paper2-theory",
        title: "Paper 2 Theory",
        focus: "Systems, internet, social implications, information management, and integrated scenario reading.",
        support: "Theory stays separate unless it directly supports practical execution.",
        paperLabel: "Theory",
      },
      {
        id: "cat-mastery",
        title: "Practical Integration",
        focus: "Final integrated execution when all application gates are complete.",
        support: "This only opens once the application foundations are no longer leaking.",
        paperLabel: "Mastery",
      },
    ],
  },
  n5: {
    title: "Computer Practice N5",
    mantra: "Discipline first. Marks follow structure.",
    urgency:
      "This is the last intervention window before internal and external pressure closes in. Missing class submissions and inconsistent routine are already costing marks.",
    streamNote:
      "Paper 1 and Paper 2 stay split by topic group. Coursework matters, but entry to the external exam still depends on securing the required threshold.",
    sections: [
      {
        id: "n5-paper1",
        title: "Paper 1 Practical Control",
        focus: "Document production, spreadsheet accuracy, interpretation of instructions, and timed execution.",
        support: "Low confidence means more coached tasks before a full internal-style paper is released.",
        paperLabel: "Paper 1",
      },
      {
        id: "n5-paper2",
        title: "Paper 2 Theory and Concepts",
        focus: "Terminology, system logic, and short-form explanation that supports practical decisions.",
        support: "Theory remains separate unless the concept is required to fix practical errors.",
        paperLabel: "Paper 2",
      },
      {
        id: "n5-internal",
        title: "Internal Exam Readiness",
        focus: "Full-paper control, timing discipline, and the quality needed to protect the 40% qualification line.",
        support: "Any priority area below 70% routes the learner into extra lesson pressure.",
        paperLabel: "Internal",
      },
    ],
  },
  n6: {
    title: "Computer Practice N6",
    mantra: "Precision under pressure is the standard now.",
    urgency:
      "By this stage the student should already be moving with independence. If the current results still show drift, hesitation, or missed submissions, the intervention has to become firmer.",
    streamNote:
      "N6 demands stronger communication, theory translation, and higher practical control. The student must prove they can sustain that under timed conditions.",
    sections: [
      {
        id: "n6-paper1",
        title: "Paper 1 Advanced Practical",
        focus: "Higher-level execution, communication layout, data handling, and more consistent accuracy.",
        support: "Low confidence expands the practical sequence before full-paper release.",
        paperLabel: "Paper 1",
      },
      {
        id: "n6-paper2",
        title: "Paper 2 Theory and Communication",
        focus: "Communication technologies, theory explanation, and technical interpretation.",
        support: "Concept gaps here feed back into practical correction where needed.",
        paperLabel: "Paper 2",
      },
      {
        id: "n6-internal",
        title: "Internal Exam Readiness",
        focus: "Internal exam weighting, qualification control, and sustained timed performance.",
        support: "Below-70 performance still triggers lesson and reassessment pressure.",
        paperLabel: "Internal",
      },
    ],
  },
};

const confidenceLabels: ConfidenceBand[] = ["low", "unstable", "working", "strong"];
const studentSubjectCatalog = getSubjectCatalog().filter(
  (subject) => subject.code === "n5" || subject.code === "n6"
);

function parseSubjectSelection(value: string | null | undefined): SubjectCode | null {
  if (value === "n5" || value === "n6") {
    return value;
  }

  return null;
}

function getConfidencePlan(confidence: ConfidenceBand) {
  switch (confidence) {
    case "low":
      return {
        taskLoad: 4,
        message: "Guided recovery route. This learner needs scaffolded practice before progression.",
      };
    case "unstable":
      return {
        taskLoad: 3,
        message: "Coached practice route. The section stays active until output becomes repeatable.",
      };
    case "working":
      return {
        taskLoad: 2,
        message: "Targeted proof route. The learner still has to prove consistency under timing.",
      };
    case "strong":
      return {
        taskLoad: 1,
        message: "Mastery confirmation route. One strong assessment can be enough before the next release.",
      };
  }
}

function readConfidenceStore(subjectCode: SubjectCode) {
  if (typeof window === "undefined") {
    return {} as Record<string, ConfidenceBand>;
  }

  const raw = window.localStorage.getItem(`subject-confidence-${subjectCode}`);
  if (!raw) {
    return {} as Record<string, ConfidenceBand>;
  }

  try {
    return JSON.parse(raw) as Record<string, ConfidenceBand>;
  } catch {
    return {} as Record<string, ConfidenceBand>;
  }
}

function HomeContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedSubjectCode = parseSubjectSelection(searchParams.get("subject"));
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<SubjectCode | null>(() => {
    const storedSubjectCode = readStoredSubjectCodeOptional();
    const sanitizedStoredSubjectCode =
      storedSubjectCode === "n5" || storedSubjectCode === "n6" ? storedSubjectCode : null;
    return requestedSubjectCode ?? sanitizedStoredSubjectCode;
  });
  const subjectCode = selectedSubjectCode ?? null;
  const activeSubjectCode = selectedSubjectCode ?? "n5";
  const blueprint = streamBlueprints[activeSubjectCode];
  const [confidenceMap, setConfidenceMap] = useState<Record<string, ConfidenceBand>>({});
  const lockedStudentCode = useSyncExternalStore(
    subscribeToStudentSession,
    readStoredStudentCode,
    () => ""
  );
  const lockedStudentName = useSyncExternalStore(
    subscribeToStudentSession,
    readStoredStudentName,
    () => ""
  );
  const lockedSubjectCode = readStoredSubjectCodeOptional();
  const [streamBootstrapLoading, setStreamBootstrapLoading] = useState(true);
  const [routeChecking, setRouteChecking] = useState(false);

  useEffect(() => {
    if (requestedSubjectCode) {
      setSelectedSubjectCode(requestedSubjectCode);
    }
  }, [requestedSubjectCode]);

  useEffect(() => {
    if (!selectedSubjectCode) {
      return;
    }
    writeStoredSubjectCode(selectedSubjectCode);
  }, [selectedSubjectCode]);

  useEffect(() => {
    if (!selectedSubjectCode) {
      setConfidenceMap({});
      return;
    }
    setConfidenceMap(readConfidenceStore(selectedSubjectCode));
  }, [selectedSubjectCode]);

  useEffect(() => {
    if (lockedStudentCode) {
      setStreamBootstrapLoading(false);
      return;
    }
    const timer = window.setTimeout(() => setStreamBootstrapLoading(false), 3000);
    return () => window.clearTimeout(timer);
  }, [lockedStudentCode]);

  const readinessCards = useMemo(
    () =>
      (blueprint?.sections ?? []).map((section) => {
        const confidence = confidenceMap[section.id] ?? "unstable";
        return {
          section,
          confidence,
          plan: getConfidencePlan(confidence),
        };
      }),
    [blueprint?.sections, confidenceMap]
  );

  function updateConfidence(sectionId: string, value: ConfidenceBand) {
    if (!selectedSubjectCode) {
      return;
    }
    setConfidenceMap((current) => {
      const next = { ...current, [sectionId]: value };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          `subject-confidence-${selectedSubjectCode}`,
          JSON.stringify(next)
        );
      }
      return next;
    });
  }

  async function openWithSessionPreflight(target: "dashboard" | "practice") {
    const fallbackSubject = subjectCode ?? lockedSubjectCode ?? "n5";
    const targetPath = `/${target}?subject=${encodeURIComponent(fallbackSubject)}`;
    if (!lockedStudentCode) {
      window.location.href = buildStudentAccessHref(fallbackSubject, targetPath);
      return;
    }
    setRouteChecking(true);
    try {
      const response = await fetch("/api/intervention/student-session", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        const restored = await ensureStudentServerSession();
        window.location.href = restored
          ? targetPath
          : buildStudentAccessHref(fallbackSubject, targetPath);
        return;
      }
      const payload = (await response.json()) as {
        active?: boolean;
        session?: { studentCode?: string; subjectCode?: string } | null;
      };
      const activeSession = Boolean(payload.active && payload.session?.studentCode);
      const resolvedSubject =
        payload.session?.subjectCode ?? lockedSubjectCode ?? fallbackSubject;
      if (!activeSession) {
        const restored = await ensureStudentServerSession();
        window.location.href = restored
          ? `/${target}?subject=${resolvedSubject}`
          : buildStudentAccessHref(resolvedSubject as SubjectCode, `/${target}?subject=${resolvedSubject}`);
        return;
      }
      window.location.href = `/${target}?subject=${resolvedSubject}`;
    } catch {
      const restored = await ensureStudentServerSession();
      window.location.href = restored
        ? targetPath
        : buildStudentAccessHref(fallbackSubject, targetPath);
    } finally {
      setRouteChecking(false);
    }
  }

  if (streamBootstrapLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-[radial-gradient(circle_at_top,rgba(217,119,6,0.16),transparent_30%),linear-gradient(180deg,#fff8ef_0%,#f8fafc_34%,#fefce8_100%)] px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-md rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-lg">
          <div className="text-xs font-bold uppercase tracking-[0.24em] text-amber-700">
            Loading Stream Access
          </div>
          <div className="mt-3 text-lg font-semibold text-slate-900">
            Preparing your learner view...
          </div>
          <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-amber-500" />
          </div>
        </div>
      </div>
    );
  }

  if (!selectedSubjectCode) {
    return (
      <div className="flex flex-1 flex-col bg-[radial-gradient(circle_at_top,rgba(217,119,6,0.16),transparent_30%),linear-gradient(180deg,#fff8ef_0%,#f8fafc_34%,#fefce8_100%)] px-4 py-10 sm:px-6 lg:px-8">
        <main className="mx-auto w-full max-w-6xl">
          <section className="rounded-[2rem] border border-white/80 bg-white/92 p-8 shadow-2xl shadow-amber-100/50 backdrop-blur">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-amber-600">
              Sankofa Digital Edu_Labs
            </p>
            <h1 className="mb-4 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
              Sankofa Mastery Philosophy
            </h1>
            <p className="max-w-3xl text-lg leading-relaxed text-slate-700">
              We learn by going back to recover what was missed, then moving forward with
              disciplined practice. This platform does not reward guessing; it rewards evidence,
              correction, and repeatable performance under pressure.
            </p>
            {lockedStudentCode ? (
              <div className="mt-4 text-sm text-slate-500">
                Current locked learner:{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {lockedStudentName || lockedStudentCode}
                </span>
              </div>
            ) : null}
          </section>

          <section className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">Select your stream</h2>
            <p className="mt-2 text-sm text-slate-600">
              Choose a stream first. The platform only reveals assessments, resources, and
              progression controls after stream selection.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {studentSubjectCatalog.map((stream) => (
                <Link
                  key={stream.code}
                  href={{ pathname, query: { subject: stream.code } }}
                  className="rounded-[1.5rem] border border-slate-200 bg-slate-50 px-4 py-5 transition hover:bg-white"
                >
                  <h3 className="font-bold uppercase text-slate-900">{stream.code}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{stream.title}</p>
                </Link>
              ))}
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/students"
                className="w-full rounded-2xl bg-slate-950 px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.18em] text-white hover:bg-slate-800 sm:w-auto"
              >
                Open Student Access
              </Link>
              <Link
                href="/guide"
                className="w-full rounded-2xl border border-slate-300 bg-white px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.18em] text-slate-900 hover:bg-slate-50 sm:w-auto"
              >
                Read Platform Guide
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-[radial-gradient(circle_at_top,rgba(217,119,6,0.16),transparent_30%),linear-gradient(180deg,#fff8ef_0%,#f8fafc_34%,#fefce8_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <main className="mx-auto w-full max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-[1.25fr,0.95fr]">
          <section className="rounded-[2rem] border border-white/80 bg-white/92 p-8 shadow-2xl shadow-amber-100/50 backdrop-blur">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-amber-600">
              Sankofa Digital Edu_Labs
            </p>
            <h1 className="mb-4 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
              Computer Mastery System
            </h1>
            <p className="max-w-3xl text-lg leading-relaxed text-slate-700">
              {blueprint.mantra} This system exists because the class is now at the
              critical stage. Goals are not being met by hope, late starts, missed
              class submissions, or unstable exam discipline.
            </p>
            <div className="mt-6 rounded-[1.5rem] border border-amber-200 bg-amber-50 px-5 py-5 text-sm leading-6 text-amber-950">
              <strong className="block text-xs uppercase tracking-[0.22em] text-amber-700">
                Current Stream
              </strong>
              <span className="mt-2 block text-lg font-bold text-slate-950">
                {blueprint.title}
              </span>
              <span className="mt-2 block">{blueprint.streamNote}</span>
              {lockedStudentCode ? (
                <div className="mt-4 rounded-xl border border-amber-300 bg-white px-3 py-3 text-xs font-semibold text-amber-900">
                  Stream switching is disabled while this learner profile is locked.
                </div>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {studentSubjectCatalog.map((stream) => (
                    <Link
                      key={stream.code}
                      href={{ pathname, query: { subject: stream.code } }}
                      className={`rounded-xl border px-3 py-3 text-xs font-bold uppercase tracking-[0.14em] transition ${
                        stream.code === subjectCode
                          ? "border-amber-500 bg-white text-amber-900"
                          : "border-amber-200 bg-amber-100/50 text-amber-900 hover:bg-white"
                      }`}
                    >
                      {stream.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              {lockedStudentCode ? (
                <>
                  <button
                    type="button"
                    disabled={routeChecking}
                    onClick={() => void openWithSessionPreflight("dashboard")}
                    className="w-full rounded-2xl bg-slate-950 px-8 py-4 text-center text-base font-bold uppercase tracking-[0.18em] text-white transition hover:bg-slate-800 disabled:opacity-60 sm:w-auto"
                  >
                    {routeChecking ? "Checking Access..." : "Open My Dashboard"}
                  </button>
                  <button
                    type="button"
                    disabled={routeChecking}
                    onClick={() => void openWithSessionPreflight("practice")}
                    className="w-full rounded-2xl border border-slate-300 bg-white px-8 py-4 text-center text-base font-bold uppercase tracking-[0.18em] text-slate-900 transition hover:bg-slate-50 disabled:opacity-60 sm:w-auto"
                  >
                    Open Recovery
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href={{
                      pathname: "/students",
                      query: { subject: subjectCode },
                    }}
                    className="w-full rounded-2xl bg-slate-950 px-8 py-4 text-center text-base font-bold uppercase tracking-[0.18em] text-white transition hover:bg-slate-800 sm:w-auto"
                  >
                    Open Student Access
                  </Link>
                  {subjectCode === "n5" ? (
                    <Link
                      href="/n5-gates"
                      className="w-full rounded-2xl border border-emerald-300 bg-emerald-50 px-8 py-4 text-center text-base font-bold uppercase tracking-[0.18em] text-emerald-900 transition hover:bg-emerald-100 sm:w-auto"
                    >
                      Open N5 Gate Library
                    </Link>
                  ) : null}
                </>
              )}
            </div>
            {lockedStudentCode ? (
              <div className="mt-4 text-sm text-slate-500">
                Current locked learner:{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {lockedStudentName || lockedStudentCode}
                </span>
              </div>
            ) : null}
            <div className="mt-4">
              <Link
                href={{ pathname: "/guide", query: { subject: subjectCode } }}
                className="text-sm font-semibold text-amber-700 hover:text-amber-800"
              >
                Read the full app guide
              </Link>
            </div>
          </section>

          <aside className="rounded-[2rem] border border-slate-200 bg-slate-950 p-8 text-left text-slate-100 shadow-2xl shadow-slate-300/20">
            <div className="mb-3 text-sm font-semibold uppercase tracking-[0.22em] text-amber-300">
              Readiness Route
            </div>
            <h2 className="mb-4 text-2xl font-bold">Your Workload Follows Your Map</h2>
            <div className="space-y-4 text-sm leading-6 text-slate-300">
              <p>
                The readiness map is not a gate. It is the route selector that decides how much
                support, practice, recovery, and proof each learner receives.
              </p>
              <p>
                A learner sitting near 70% should not receive the same workload as a learner
                sitting near 20%. Choose honestly so the system can route you as an individual.
              </p>
              <p>{blueprint.urgency}</p>
              <Link
                href="/register"
                className="inline-flex rounded-xl border border-amber-300 px-4 py-3 text-xs font-black uppercase tracking-[0.16em] text-amber-100 hover:bg-slate-900"
              >
                Open Online Register
              </Link>
            </div>
          </aside>
        </div>

        <div className="mt-8">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-xs font-black uppercase tracking-[0.2em] text-amber-700">
                  Required First
                </div>
                <h2 className="mt-2 text-2xl font-bold text-slate-900">Readiness Map</h2>
              </div>
              <Link
                href="/students"
                className="rounded-xl border border-slate-300 px-4 py-3 text-xs font-black uppercase tracking-[0.14em] text-slate-800 hover:bg-slate-50"
              >
                Open Student Access
              </Link>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Set your confidence honestly. The map routes learners into different support
              paths, so a 70% learner is not treated like a 20% learner. Lower confidence
              creates more support tasks; stronger confidence moves toward proof and release.
            </p>
            <div className="mt-6 space-y-4">
              {readinessCards.map(({ section, confidence, plan }) => (
                <details
                  key={section.id}
                  className="group rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 open:bg-white"
                >
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-600">
                        {section.paperLabel}
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">{section.title}</h3>
                    </div>
                    <span className="rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                      {confidence}
                    </span>
                  </summary>
                  <p className="mt-4 text-sm leading-6 text-slate-600">{section.focus}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-500">{section.support}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {confidenceLabels.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateConfidence(section.id, option)}
                        className={`rounded-xl px-3 py-3 text-xs font-bold uppercase tracking-[0.18em] transition ${
                          option === confidence
                            ? "bg-amber-500 text-white"
                            : "bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
                    <div className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
                      Required Task Load
                    </div>
                    <div className="mt-2 text-2xl font-black text-slate-950">
                      {plan.taskLoad} task{plan.taskLoad === 1 ? "" : "s"}
                    </div>
                    <p className="mt-2 text-sm text-slate-700">{plan.message}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 text-left md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-slate-900">Be On Time</h3>
            <p className="text-sm leading-6 text-slate-600">
              Late starts are not accepted. The timer starts from the official opening.
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-slate-900">Timer Means Timer</h3>
            <p className="text-sm leading-6 text-slate-600">
              No extra time is created by leaving, refreshing, or asking afterwards.
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-slate-900">Ask Early</h3>
            <p className="text-sm leading-6 text-slate-600">
              If something is unclear, ask immediately. No one will rescue an individual task at the end.
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-slate-900">Device Discipline</h3>
            <p className="text-sm leading-6 text-slate-600">
              Until the internal exam, phones are for music or research only. No calls. No social media.
            </p>
          </div>
        </div>

        <div className="mt-10 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-2xl font-bold text-slate-900">Conditions Of Use</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[1.25rem] bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              Gates do not open because a student is tired of waiting. They open when the previous work is complete.
            </div>
            <div className="rounded-[1.25rem] bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              Notes have already been given. This system is for correction, repetition, timing, and proof.
            </div>
            <div className="rounded-[1.25rem] bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              If effort is shown in the extra lesson, another assessment on the same concept may be released.
            </div>
            <div className="rounded-[1.25rem] bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              The point is not to look busy. The point is to reach the required standard before the real paper does the exposing.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading home...</div>}>
      <HomeContent />
    </Suspense>
  );
}
