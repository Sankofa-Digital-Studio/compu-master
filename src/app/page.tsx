"use client";

import Link from "next/link";
import SankofaLoader from "@/components/SankofaLoader";
import {
  announceConfirmationSuccess,
  waitForConfirmationToast,
} from "@/components/AsyncFeedback";
import { Suspense, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  buildStudentAccessHref,
  clearStoredSubjectCode,
  ensureStudentServerSession,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCodeOptional,
  subscribeToStudentSession,
  writeStoredSubjectCode,
} from "@/lib/studentSession";
import type { SubjectCode } from "@/lib/interventionAttempt";

type ConfidenceBand = "low" | "unstable" | "working" | "strong";
type LearningPathCode =
  | SubjectCode
  | "information-processing-n6"
  | "comptia"
  | "cisco";
type ReadinessAccessRoute = "low" | "unstable" | "working" | "strong";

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
        support: "Foundation confidence receives guided practice before the full practical combination unlocks.",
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
        support: "Foundation confidence receives coached practice before a full internal-style paper is released.",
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
        support: "Priority areas below the target threshold receive a curated bridge toward 85%.",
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
        support: "Foundation confidence expands the practical sequence before full-paper release.",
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
        support: "Below-target performance receives a curated bridge toward controlled exam readiness.",
        paperLabel: "Internal",
      },
    ],
  },
};

const confidenceLabels: ConfidenceBand[] = ["low", "unstable", "working", "strong"];
const primaryLoaderMessages = [
  "Sankofa: recover the lesson, then carry it forward.",
  "Discipline first. Marks follow structure.",
  "No guessing today—show the evidence.",
  "Slow is smooth; smooth becomes accurate.",
  "Correct the weak step, not the whole learner.",
  "Your next mark is hidden inside the correction.",
  "Do the small step properly; the bigger task will follow.",
  "You are not starting again. You are strengthening the route.",
  "Proof before confidence. Practice before pressure.",
  "Mr Otto: name the step, show the method, finish with evidence.",
  "Mr Otto: if you can explain the why, you can control the how.",
  "Fetch strength from the past and move forward with control.",
] as const;

type LearningPathCard = {
  code: LearningPathCode;
  title: string;
  note: string;
  status: "live" | "locked" | "roadmap";
  href?: string;
};

const learningPathGroups: Array<{
  code: "nated" | "certifications" | "nsc";
  title: string;
  description: string;
  paths: LearningPathCard[];
}> = [
  {
    code: "nated",
    title: "NATED",
    description: "National N Diploma learning paths",
    paths: [
      { code: "n5", title: "Computer Practice N5", note: "Live CBT gates, dashboard, recovery, and lecturer-controlled release path.", status: "live" },
      { code: "n6", title: "Computer Practice N6", note: "Live learner access shell with N6 progression controls.", status: "live" },
      { code: "information-processing-n6", title: "Information Processing N6", note: "NATED learning path reserved for a later build pass.", status: "roadmap" },
    ],
  },
  {
    code: "certifications",
    title: "Certifications",
    description: "Industry certification learning paths",
    paths: [
      { code: "cisco", title: "Cisco", note: "Networking certification learning path reserved for a later build pass.", status: "roadmap" },
      { code: "comptia", title: "CompTIA A+", note: "Foundation onboarding preview is open. Modules and lab resources remain lecturer-reviewed before release.", status: "live", href: "/comptia" },
    ],
  },
  {
    code: "nsc",
    title: "NSC",
    description: "National Senior Certificate learning paths",
    paths: [
      { code: "cat", title: "CAT Grade 12", note: "Source-led C01/C06 guided CAT gates with lecturer-controlled release.", status: "live" },
    ],
  },
];

function parseSubjectSelection(value: string | null | undefined): SubjectCode | null {
  if (value === "cat" || value === "n5" || value === "n6") {
    return value;
  }

  return null;
}

function getConfidencePlan(confidence: ConfidenceBand) {
  switch (confidence) {
    case "low":
      return {
        threshold: "45-55%",
        route: "Foundation stabilising route",
        message: "Build the missing anchors first, then move into targeted proof.",
      };
    case "unstable":
      return {
        threshold: "60-65%",
        route: "Stability route",
        message: "Convert near-misses into repeatable steps before timing pressure increases.",
      };
    case "working":
      return {
        threshold: "70-85%",
        route: "85% bridge route",
        message: "You do not need all the basics. Your path is a mastery assessment aimed at moving 70% toward 85%.",
      };
    case "strong":
      return {
        threshold: "85-90%",
        route: "Exam proof route",
        message: "Your path is three topic-linked exam papers from the question bank to confirm durable readiness.",
      };
  }
}

function getReadinessAccessRoute(confidenceMap: Record<string, ConfidenceBand>) {
  const selections = Object.values(confidenceMap);
  if (selections.includes("strong")) return "strong" as const;
  if (selections.includes("working")) return "working" as const;
  if (selections.includes("unstable")) return "unstable" as const;
  return "low" as const;
}

function writeReadinessAccessRoute(
  subjectCode: SubjectCode,
  route: ReadinessAccessRoute
) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    `readiness-access-route-${subjectCode}`,
    JSON.stringify({
      route,
      selectedAt: Date.now(),
    })
  );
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

function readReadinessMapSaved(subjectCode: SubjectCode) {
  if (typeof window === "undefined") {
    return false;
  }

  return Boolean(
    window.localStorage.getItem(`readiness-map-summary-${subjectCode}`) ??
      window.localStorage.getItem(`readiness-access-route-${subjectCode}`)
  );
}

function saveReadinessMapSummary(
  subjectCode: SubjectCode,
  selections: Record<string, ConfidenceBand>
) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    `readiness-map-summary-${subjectCode}`,
    JSON.stringify({
      subjectCode,
      selections,
      savedAt: Date.now(),
    })
  );
}

function HomeContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedSubjectCode =
    parseSubjectSelection(searchParams.get("subject")) ??
    (searchParams.has("subject-n5") ? "n5" : null);
  const [selectedSubjectCode, setSelectedSubjectCode] = useState<SubjectCode | null>(() => {
    const storedSubjectCode = readStoredSubjectCodeOptional();
    const sanitizedStoredSubjectCode =
      storedSubjectCode === "cat" || storedSubjectCode === "n5" || storedSubjectCode === "n6"
        ? storedSubjectCode
        : null;
    return requestedSubjectCode ?? sanitizedStoredSubjectCode;
  });
  const subjectCode = selectedSubjectCode ?? null;
  const activeSubjectCode = selectedSubjectCode ?? "n5";
  const blueprint = streamBlueprints[activeSubjectCode];
  const [confidenceMap, setConfidenceMap] = useState<Record<string, ConfidenceBand>>({});
  const [readinessMapSaved, setReadinessMapSaved] = useState(false);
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
  const [showReadinessPrompt, setShowReadinessPrompt] = useState(false);
  const [showReadinessReview, setShowReadinessReview] = useState(false);
  const [openReadinessSection, setOpenReadinessSection] = useState<string | null>(null);
  const [openLearningPathGroup, setOpenLearningPathGroup] = useState<
    (typeof learningPathGroups)[number]["code"] | null
  >(null);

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
      setReadinessMapSaved(false);
      return;
    }
    setConfidenceMap(readConfidenceStore(selectedSubjectCode));
    setReadinessMapSaved(readReadinessMapSaved(selectedSubjectCode));
  }, [selectedSubjectCode]);

  useEffect(() => {
    if (lockedStudentCode) {
      setStreamBootstrapLoading(false);
      return;
    }
    const timer = window.setTimeout(() => setStreamBootstrapLoading(false), 3000);
    return () => window.clearTimeout(timer);
  }, [lockedStudentCode]);

  useLayoutEffect(() => {
    document.documentElement.dataset.sankofaLoader = streamBootstrapLoading ? "true" : "false";
    return () => {
      delete document.documentElement.dataset.sankofaLoader;
    };
  }, [streamBootstrapLoading]);

  const readinessCards = useMemo(
    () =>
      (blueprint?.sections ?? []).map((section) => {
        const confidence = confidenceMap[section.id] ?? null;
        return {
          section,
          confidence,
          plan: confidence ? getConfidencePlan(confidence) : null,
        };
      }),
    [blueprint?.sections, confidenceMap]
  );
  const readinessMapComplete = readinessCards.every(({ confidence }) => Boolean(confidence));
  const readinessAccessRoute = getReadinessAccessRoute(confidenceMap);

  function updateConfidence(
    sectionId: string,
    value: ConfidenceBand,
    sectionIndex: number
  ) {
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

    const nextSection = readinessCards[sectionIndex + 1]?.section;
    const focusSectionId = nextSection?.id ?? sectionId;
    setOpenReadinessSection(nextSection?.id ?? null);

    window.requestAnimationFrame(() => {
      const nextTrigger = document.getElementById(
        `readiness-trigger-${focusSectionId}`
      );
      nextTrigger?.focus({ preventScroll: true });
      nextTrigger?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "center",
      });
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

  function scrollToReadinessMap() {
    setShowReadinessPrompt(false);
    document
      .getElementById("readiness-map")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openStudentAccessAfterReadiness() {
    if (!readinessMapComplete) {
      setShowReadinessPrompt(true);
      return;
    }

    setShowReadinessReview(true);
  }

  async function confirmReadinessAndOpenStudentAccess() {
    const fallbackSubject = subjectCode ?? lockedSubjectCode ?? "n5";
    writeReadinessAccessRoute(fallbackSubject, readinessAccessRoute);
    saveReadinessMapSummary(fallbackSubject, confidenceMap);
    setReadinessMapSaved(true);
    announceConfirmationSuccess("Readiness route confirmed successfully.");
    await waitForConfirmationToast();
    window.location.href = buildStudentAccessHref(
      fallbackSubject,
      "/dashboard?subject=" + encodeURIComponent(fallbackSubject)
    );
  }

  if (streamBootstrapLoading) {
    return (
      <div className="sankofa-hero-bg sankofa-primary-loader fixed inset-0 z-[200] flex flex-col items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="sankofa-panel sankofa-primary-loader__status w-[min(32rem,calc(100%_-_2rem))] rounded-3xl p-5">
          <SankofaLoader compact details={primaryLoaderMessages} rotationMs={900} />
        </div>
      </div>
    );
  }
  if (!selectedSubjectCode) {
    return (
      <div className="sankofa-hero-bg flex flex-1 flex-col px-4 py-10 sm:px-6 lg:px-8">
        <main className="mx-auto w-full max-w-6xl">
          <section className="sankofa-panel rounded-[2rem] p-8 backdrop-blur">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-amber-300">
              Sankofa Digital Edu_Labs
            </p>
            <h1 className="mb-4 text-4xl font-black tracking-tight text-amber-50 sm:text-5xl">
              Sankofa Mastery Philosophy
            </h1>
            <p className="max-w-3xl text-lg leading-relaxed text-amber-100/80">
              We learn by going back to recover what was missed, then moving forward with
              disciplined practice. This platform does not reward guessing; it rewards evidence,
              correction, and repeatable performance under pressure.
            </p>
            {lockedStudentCode ? (
              <div className="mt-4 text-sm text-amber-100/70">
                Current locked learner:{" "}
                <span className="font-semibold text-amber-50">
                  {lockedStudentName || lockedStudentCode}
                </span>
              </div>
            ) : null}
          </section>

          <section className="sankofa-panel mt-8 rounded-[2rem] p-6">
            <h2 className="text-2xl font-bold text-amber-50">Select your learning path</h2>
            <p className="mt-2 text-sm text-amber-100/70">
              Choose a learning path first. Live paths open student access, resources, and
              progression controls; roadmap paths show where the platform is going next.
            </p>
            <nav aria-label="Learning path groups" className="mt-5 grid gap-3">
              {learningPathGroups.map((group) => {
                const isOpen = openLearningPathGroup === group.code;
                const panelId = "learning-path-panel-" + group.code;

                return (
                  <section
                    key={group.code}
                    className={
                      isOpen
                        ? "overflow-hidden rounded-[1.25rem] border border-amber-300/70 bg-amber-950/20 shadow-lg shadow-amber-950/20 transition"
                        : "overflow-hidden rounded-[1.25rem] border border-amber-400/25 bg-black/20 transition"
                    }
                  >
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() =>
                          setOpenLearningPathGroup((current) =>
                            current === group.code ? null : group.code
                          )
                        }
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-amber-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300"
                      >
                        <span>
                          <span className="block text-sm font-black uppercase tracking-[0.18em] text-amber-300">
                            {group.title}
                          </span>
                          <span className="mt-1 block text-xs text-amber-100/60">
                            {group.description}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={
                            isOpen
                              ? "flex h-9 w-9 shrink-0 rotate-180 items-center justify-center rounded-full border border-amber-300/50 bg-amber-400 text-xl font-black text-slate-950 transition"
                              : "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber-300/50 bg-black/40 text-xl font-black text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                          }
                        >
                          ▾
                        </span>
                      </button>
                    </h3>
                    {isOpen ? (
                      <div id={panelId} className="grid gap-2 border-t border-amber-400/20 px-4 py-4">
                        {group.paths.map((path) =>
                          path.status === "roadmap" ? (
                            <div key={path.code} className="rounded-xl border border-dashed border-amber-400/25 bg-black/20 px-4 py-3 opacity-80">
                              <div className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-500">Roadmap</div>
                              <h4 className="mt-1 font-bold uppercase text-amber-100">{path.title}</h4>
                              <p className="mt-1 text-xs leading-5 text-amber-100/65">{path.note}</p>
                            </div>
                          ) : (
                            <Link
                              key={path.code}
                              href={path.href ?? { pathname, query: { subject: path.code } }}
                              aria-current={path.code === subjectCode ? "page" : undefined}
                              className={
                                path.code === subjectCode
                                  ? "rounded-xl border border-amber-300 bg-amber-400 px-4 py-3 text-slate-950 shadow-lg shadow-amber-500/20 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                                  : "rounded-xl border border-amber-400/35 bg-black/40 px-4 py-3 text-amber-100 transition hover:border-amber-300 hover:bg-amber-500/15 hover:text-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                              }
                            >
                              <div className="text-[10px] font-black uppercase tracking-[0.18em] text-current/75">
                                {path.status === "live" ? "Live" : "Lecturer gated"}
                              </div>
                              <h4 className="mt-1 font-bold uppercase">{path.title}</h4>
                              <p className="mt-1 text-xs leading-5 opacity-80">{path.note}</p>
                            </Link>
                          )
                        )}
                      </div>
                    ) : null}
                  </section>
                );
              })}
            </nav>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowReadinessPrompt(true)}
                className="w-full rounded-2xl bg-amber-500 px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.18em] text-slate-950 hover:bg-amber-400 sm:w-auto"
              >
                Open Student Access
              </button>
              <Link
                href="/guide"
                className="w-full rounded-2xl border border-amber-400/50 bg-black/30 px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.18em] text-amber-100 hover:bg-amber-950/40 sm:w-auto"
              >
                Read Platform Guide
              </Link>
            </div>
          </section>
        </main>
      {showReadinessPrompt ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
            <div className="max-w-md rounded-3xl border border-amber-400/40 bg-zinc-950 p-6 text-amber-50 shadow-2xl">
              <div className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
                Readiness route needed
              </div>
              <h2 className="mt-3 text-2xl font-black">Choose your learning path first</h2>
              <p className="mt-3 text-sm leading-6 text-amber-100/75">
                Select a live learning path, then complete the readiness map so Student
                Access can open the right route.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowReadinessPrompt(false)}
                  className="rounded-xl border border-amber-300/40 px-4 py-3 text-sm font-bold uppercase tracking-[0.14em] text-amber-100"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="sankofa-hero-bg flex flex-1 flex-col px-4 py-10 sm:px-6 lg:px-8">
      <main className="mx-auto w-full max-w-6xl">
        <div className="grid gap-8 lg:grid-cols-[1.25fr,0.95fr]">
          <section className="sankofa-panel rounded-[2rem] p-8 backdrop-blur">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-amber-300">
              Sankofa Digital Edu_Labs
            </p>
            <h1 className="mb-4 text-4xl font-black tracking-tight text-amber-50 sm:text-5xl">
              Computer Mastery System
            </h1>
            <p className="max-w-3xl text-lg leading-relaxed text-amber-100/80">
              {blueprint.mantra} This system exists because the class is now at the
              target-moving stage. The goal is to turn current performance into a clear,
              curated route toward stronger proof, better timing, and confident exam output.
            </p>
            <div className="mt-6 rounded-[1.5rem] border border-amber-400/30 bg-black/45 px-5 py-5 text-sm leading-6 text-amber-100">
              <strong className="block text-xs uppercase tracking-[0.22em] text-amber-300">
                Current Learning Path
              </strong>
              <span className="mt-2 block text-lg font-bold text-amber-50">
                {blueprint.title}
              </span>
              <span className="mt-2 block">{blueprint.streamNote}</span>
              {lockedStudentCode ? (
                <div className="mt-4 rounded-xl border border-amber-400/40 bg-black/40 px-3 py-3 text-xs font-semibold text-amber-100">
                  Learning path switching is disabled while this learner profile is locked.
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-amber-300/50 bg-amber-950/20 p-4">
                  <div className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">
                    Selected path
                  </div>
                  <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="font-bold uppercase text-amber-50">{blueprint.title}</div>
                      <p className="mt-1 text-xs leading-5 text-amber-100/70">
                        This is the only active learning path for this session.
                      </p>
                    </div>
                    <Link
                      href={pathname}
                      onClick={() => {
                        clearStoredSubjectCode();
                        setSelectedSubjectCode(null);
                        setOpenLearningPathGroup(null);
                      }}
                      className="rounded-xl border border-amber-300/60 bg-black/35 px-4 py-3 text-center text-xs font-black uppercase tracking-[0.14em] text-amber-100 transition hover:border-amber-200 hover:bg-amber-500/15 hover:text-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      Change learning path
                    </Link>
                  </div>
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
                    className="w-full rounded-2xl bg-amber-500 px-8 py-4 text-center text-base font-bold uppercase tracking-[0.18em] text-slate-950 transition hover:bg-amber-400 disabled:opacity-60 sm:w-auto"
                  >
                    {routeChecking ? "Checking Access..." : "Open My Dashboard"}
                  </button>
                  <button
                    type="button"
                    disabled={routeChecking}
                    onClick={() => void openWithSessionPreflight("practice")}
                    className="w-full rounded-2xl border border-amber-400/50 bg-black/30 px-8 py-4 text-center text-base font-bold uppercase tracking-[0.18em] text-amber-100 transition hover:bg-amber-950/40 disabled:opacity-60 sm:w-auto"
                  >
                    Open Recovery
                  </button>
                </>
              ) : (
                <>
                  {readinessMapComplete ? (
                    <button
                      type="button"
                      onClick={openStudentAccessAfterReadiness}
                      className="w-full rounded-2xl bg-amber-500 px-8 py-4 text-center text-base font-bold uppercase tracking-[0.18em] text-slate-950 transition hover:bg-amber-400 sm:w-auto"
                    >
                      Open Student Access
                    </button>
                  ) : null}
                  {subjectCode === "n5" ? (
                    <Link
                      href="/n5-gates"
                      className="w-full rounded-2xl border border-emerald-400/50 bg-emerald-950/40 px-8 py-4 text-center text-base font-bold uppercase tracking-[0.18em] text-emerald-100 transition hover:bg-emerald-900/50 sm:w-auto"
                    >
                      Open N5 Gate Library
                    </Link>
                  ) : null}
                </>
              )}
            </div>
            {lockedStudentCode ? (
              <div className="mt-4 text-sm text-amber-100/70">
                Current locked learner:{" "}
                <span className="font-semibold text-amber-50">
                  {lockedStudentName || lockedStudentCode}
                </span>
              </div>
            ) : null}
            <div className="mt-4">
              <Link
                href={{ pathname: "/guide", query: { subject: subjectCode } }}
                className="text-sm font-semibold text-amber-300 hover:text-amber-200"
              >
                Read the full app guide
              </Link>
            </div>
          </section>

          <aside className={lockedStudentCode ? "hidden" : "sankofa-panel rounded-[2rem] p-8 text-left"}>
            <div className="mb-3 text-sm font-semibold uppercase tracking-[0.22em] text-amber-300">
              Readiness Route
            </div>
            <h2 className="mb-4 text-2xl font-bold">Your Route Follows Your Map</h2>
            <div className="space-y-4 text-sm leading-6 text-slate-300">
              <p>
                The readiness map is a route selector. It helps choose the right kind of
                proof, practice, recovery, and exam preparation for each learner.
              </p>
              <p>
                A learner near 70% is not starting again. The route should move that learner
                toward 85% with curated tasks, while learners who need foundations receive the
                right support first.
              </p>
              <p>{blueprint.urgency}</p>
              <a
                href="#readiness-map"
                aria-label="Go to readiness map"
                className="readiness-chevron mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/70 text-2xl font-black text-amber-100 hover:bg-amber-950/40"
              >
                <span aria-hidden="true">⌄</span>
              </a>
            </div>
          </aside>
        </div>

        {readinessMapSaved && readinessMapComplete ? (
          <section
            id="readiness-map"
            aria-labelledby="readiness-summary-title"
            className="sankofa-panel mt-8 scroll-mt-8 rounded-[2rem] p-6"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
                  Saved To Profile
                </div>
                <h2 id="readiness-summary-title" className="mt-2 text-2xl font-bold text-amber-50">
                  Readiness Summary
                </h2>
              </div>
              <p className="text-sm text-amber-100/65">
                {activeSubjectCode.toUpperCase()} confirmed readiness bands
              </p>
            </div>

            <div className="mt-5 grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-4 overflow-x-auto pb-2">
              {readinessCards.map(({ section, confidence, plan }, index) => (
                <article
                  key={section.id}
                  className="min-w-0 rounded-2xl border border-amber-400/30 bg-black/30 p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-500 text-sm font-black text-slate-950">
                      {section.paperLabel === "Paper 1"
                        ? "P1"
                        : section.paperLabel === "Paper 2"
                          ? "P2"
                          : index + 1}
                    </div>
                    <span className="rounded-full border border-emerald-400/40 bg-emerald-950/50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-emerald-100">
                      {confidence}
                    </span>
                  </div>
                  <div className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
                    {section.paperLabel}
                  </div>
                  <h3 className="mt-2 min-h-12 text-base font-bold leading-6 text-amber-50">
                    {section.title}
                  </h3>
                  <div className="mt-4 border-t border-amber-400/20 pt-4">
                    <div className="text-3xl font-black text-white">{plan?.threshold}</div>
                    <div className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-amber-100/60">
                      Selected band percentage
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {!readinessMapSaved && !lockedStudentCode ? (
          <div id="readiness-map" className="mt-8 scroll-mt-8">
          <div className="sankofa-panel rounded-[2rem] p-6">
            <div>
              <div className="text-xs font-black uppercase tracking-[0.2em] text-amber-700">
                Required First
              </div>
              <h2 className="mt-2 text-2xl font-bold text-amber-50">Readiness Map</h2>
            </div>
            <p className="mt-3 text-sm leading-6 text-amber-100/70">
              Select the band that matches the current evidence. A learner working around 70%
              receives a focused 85% bridge, not a restart. Stronger learners move into exam
              proof; foundation routes receive the support needed before pressure increases.
            </p>
            <div className="mt-6 space-y-4">
              {readinessCards.map(({ section, confidence, plan }, sectionIndex) => {
                const isOpen = openReadinessSection === section.id;
                const panelId = "readiness-panel-" + section.id;

                return (
                  <section
                    key={section.id}
                    className={
                      isOpen
                        ? "overflow-hidden rounded-[1.5rem] border border-amber-300/50 bg-amber-950/15"
                        : "overflow-hidden rounded-[1.5rem] border border-amber-400/25 bg-black/20"
                    }
                  >
                    <h3>
                      <button
                        id={`readiness-trigger-${section.id}`}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() =>
                          setOpenReadinessSection((current) =>
                            current === section.id ? null : section.id
                          )
                        }
                        className="flex w-full items-start justify-between gap-4 px-5 py-5 text-left transition hover:bg-amber-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300"
                      >
                        <span>
                          <span className="block text-[11px] font-bold uppercase tracking-[0.22em] text-amber-600">
                            {section.paperLabel}
                          </span>
                          <span className="mt-2 block text-lg font-bold text-amber-50">
                            {section.title}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="rounded-full bg-amber-500 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-950">
                            {confidence ?? "Select band"}
                          </span>
                          <span
                            aria-hidden="true"
                            className={
                              isOpen
                                ? "flex h-8 w-8 rotate-180 items-center justify-center rounded-full border border-amber-300/50 bg-amber-400 text-lg font-black text-slate-950 transition"
                                : "flex h-8 w-8 items-center justify-center rounded-full border border-amber-300/50 bg-black/40 text-lg font-black text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                            }
                          >
                            ▾
                          </span>
                        </span>
                      </button>
                    </h3>
                    {isOpen ? (
                      <div id={panelId} className="border-t border-amber-400/20 px-5 py-5">
                        <p className="text-sm leading-6 text-amber-100/75">{section.focus}</p>
                        <p className="mt-3 text-sm leading-6 text-amber-100/60">{section.support}</p>
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {confidenceLabels.map((option) => (
                            <button
                              key={option}
                              type="button"
                              onClick={() => updateConfidence(section.id, option, sectionIndex)}
                              className={
                                option === confidence
                                  ? "rounded-xl bg-amber-500 px-3 py-3 text-xs font-bold uppercase tracking-[0.18em] text-slate-950 transition"
                                  : "rounded-xl bg-black/30 px-3 py-3 text-xs font-bold uppercase tracking-[0.18em] text-amber-100 transition hover:bg-amber-950/40"
                              }
                            >
                              {option}
                              <span className="mt-1 block text-[10px] font-semibold tracking-[0.08em] opacity-75">
                                {getConfidencePlan(option).threshold}
                              </span>
                            </button>
                          ))}
                        </div>
                        <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-950/30 px-4 py-4">
                          <div className="text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
                            Curated Route
                          </div>
                          <div className="mt-2 text-xl font-black text-amber-50">
                            {plan?.route ?? "Select a readiness band"}
                          </div>
                          <p className="mt-2 text-sm text-amber-100/75">
                            {plan?.message ??
                              "Choose the current evidence band before opening student access."}
                          </p>
                          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-amber-300/80">
                            Elite 90%+ is lecturer released only.
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </section>
                );
              })}
            </div>
            <div className="mt-6 border-t border-amber-400/20 pt-5">
              <button
                type="button"
                onClick={openStudentAccessAfterReadiness}
                className="w-full rounded-2xl bg-amber-500 px-5 py-4 text-sm font-black uppercase tracking-[0.16em] text-slate-950 transition hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
              >
                Review selections and open Student Access
              </button>
              <p className="mt-3 text-center text-xs text-amber-100/60">
                Review all three readiness selections before continuing.
              </p>
            </div>
          </div>
          </div>
        ) : null}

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
              When effort is visible in the guided session, another assessment on the same concept may be released.
            </div>
            <div className="rounded-[1.25rem] bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              The point is not to look busy. The point is to reach the required standard before the real paper does the exposing.
            </div>
          </div>
        </div>
      </main>
      {showReadinessReview ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="readiness-review-title"
        >
          <div className="w-full max-w-2xl rounded-3xl border border-amber-400/50 bg-zinc-950 p-6 text-amber-50 shadow-2xl">
            <div className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
              Readiness selection summary
            </div>
            <h2 id="readiness-review-title" className="mt-3 text-2xl font-black">
              Confirm your learning route
            </h2>
            <p className="mt-3 text-sm leading-6 text-amber-100/75">
              Check these selections before opening Student Access. Cancel returns you to the
              Readiness Map so you can make changes.
            </p>
            <dl className="mt-5 grid gap-3">
              {readinessCards.map(({ section, confidence, plan }) => (
                <div key={section.id} className="rounded-2xl border border-amber-400/25 bg-black/30 px-4 py-3">
                  <dt className="text-xs font-black uppercase tracking-[0.14em] text-amber-300">
                    {section.paperLabel} - {section.title}
                  </dt>
                  <dd className="mt-2 flex flex-wrap items-center gap-2 text-sm text-amber-100">
                    <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-slate-950">
                      {confidence} · {plan?.threshold}
                    </span>
                    <span>{plan?.route}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowReadinessReview(false)}
                className="rounded-xl border border-amber-300/50 px-4 py-3 text-sm font-bold uppercase tracking-[0.14em] text-amber-100 transition hover:bg-amber-500/15"
              >
                Cancel and change
              </button>
              <button
                type="button"
                onClick={() => void confirmReadinessAndOpenStudentAccess()}
                className="rounded-xl bg-amber-500 px-4 py-3 text-sm font-black uppercase tracking-[0.14em] text-slate-950 transition hover:bg-amber-400"
              >
                Confirm and open Student Access
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {showReadinessPrompt ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="max-w-md rounded-3xl border border-amber-400/40 bg-zinc-950 p-6 text-amber-50 shadow-2xl">
            <div className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">
              Complete your readiness route
            </div>
            <h2 className="mt-3 text-2xl font-black">Finish the map before Student Access</h2>
            <p className="mt-3 text-sm leading-6 text-amber-100/75">
              The readiness map chooses your route. Working learners receive a mastery
              assessment bridge toward 85%; strong learners receive topic-linked exam paper
              proof. Complete each section so the dashboard can open with the right guidance.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={scrollToReadinessMap}
                className="rounded-xl bg-amber-500 px-4 py-3 text-sm font-black uppercase tracking-[0.14em] text-slate-950 hover:bg-amber-400"
              >
                Complete Readiness Map
              </button>
              <button
                type="button"
                onClick={() => setShowReadinessPrompt(false)}
                className="rounded-xl border border-amber-300/40 px-4 py-3 text-sm font-bold uppercase tracking-[0.14em] text-amber-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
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
