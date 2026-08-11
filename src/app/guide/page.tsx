import Link from "next/link";
import {
  studentAppWalkthroughSegments,
  studentAppWalkthroughTotalMinutes,
  walkthroughAcceptanceCriteria,
} from "@/lib/studentAppWalkthrough";

const appFlow = [
  {
    title: "1. Student Access",
    detail:
      "The learner selects or creates a profile and locks it to the device. This protects identity and keeps the right results attached to the right student.",
  },
  {
    title: "2. Dashboard",
    detail:
      "The dashboard shows active gate, readiness band, marks risk, curriculum pathway, leak profile, and where intervention pressure should go next.",
  },
  {
    title: "3. Active Gate",
    detail:
      "The gate is the current scored activity. It should be completed before the learner jumps into more revision.",
  },
  {
    title: "4. Recovery and Support",
    detail:
      "Recovery repairs the latest leak pattern. Support resources are used only when connected to a leak, proof task, or lecturer instruction.",
  },
];

const resultsGuide = [
  {
    label: "Exam-ready",
    meaning:
      "The current gate is strong enough for progression. The learner can move forward, but should still watch the remaining smaller leaks.",
  },
  {
    label: "Developing",
    meaning:
      "The learner is moving in the right direction, but the method is not yet consistent enough to trust under pressure.",
  },
  {
    label: "Unstable",
    meaning:
      "Important errors are still repeating. Recovery should happen before another serious release.",
  },
  {
    label: "Critical",
    meaning:
      "The foundation is still too weak. The student should not move forward as if the topic is solved.",
  },
];

const leakGuide = [
  "Leaks are the error themes behind the score. They explain why marks are being lost.",
  "A leak is more useful than a raw mark because it points to the exact correction area.",
  "Recovery should usually start with the highest leak count, not with random revision.",
];

export default function GuidePage() {
  const totalHours = studentAppWalkthroughTotalMinutes / 60;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm font-semibold uppercase tracking-[0.28em] text-amber-600">
          Student App Walkthrough
        </p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 dark:text-white">
          Learn The App In About {totalHours} Hours
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-300">
          This guide turns the app into a six-hour practical walkthrough. The goal is not
          to click every screen. The goal is that each student can enter correctly, read
          evidence, attempt a gate, complete recovery, use support properly, and choose
          the next action from proof instead of guessing.
        </p>

        <section className="mt-8 rounded-[1.5rem] border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-bold text-emerald-950 dark:text-emerald-100">
                Six-Hour Walkthrough Structure
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-emerald-900 dark:text-emerald-100/80">
                Use this as one long workshop, two three-hour sessions, or six one-hour
                functional classes. Each hour must produce evidence: a profile action,
                dashboard decision, gate attempt, recovery correction, support reason,
                or independent loop reflection.
              </p>
            </div>
            <div className="rounded-2xl bg-white px-5 py-4 text-center text-sm font-black uppercase tracking-[0.18em] text-emerald-900 shadow-sm dark:bg-zinc-950 dark:text-emerald-100">
              {studentAppWalkthroughTotalMinutes} min / {totalHours} hrs
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-4">
          {studentAppWalkthroughSegments.map((segment) => (
            <article
              key={segment.id}
              id={segment.id}
              className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-6 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-600">
                    Hour {segment.hour} · {segment.minutes} minutes · {segment.appSurface}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
                    {segment.title}
                  </h2>
                </div>
                <Link
                  href={segment.route}
                  className="rounded-2xl bg-slate-950 px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:bg-slate-800"
                >
                  Open {segment.appSurface}
                </Link>
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl bg-white p-4 dark:bg-zinc-900">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Student outcome
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {segment.studentOutcome}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 dark:bg-zinc-900">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Lecturer prompt
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {segment.lecturerPrompt}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 dark:bg-zinc-900">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Evidence to collect
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {segment.evidence}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 dark:bg-zinc-900">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Metacognitive check + remediation
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {segment.metacognitiveCheck}
                  </p>
                  <p className="mt-3 text-sm font-semibold leading-6 text-amber-800 dark:text-amber-200">
                    {segment.remediationTrigger}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <section className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-6 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="text-xl font-bold text-slate-950 dark:text-white">App Flow</h2>
            <div className="mt-4 space-y-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {appFlow.map((item) => (
                <div key={item.title}>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <p className="mt-1">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-6 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="text-xl font-bold text-slate-950 dark:text-white">What Results Mean</h2>
            <div className="mt-4 space-y-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {resultsGuide.map((item) => (
                <div key={item.label}>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {item.label}
                  </div>
                  <p className="mt-1">{item.meaning}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-[1.5rem] border border-amber-200 bg-amber-50 p-6 text-sm leading-6 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
          <h2 className="text-xl font-bold">What Leaks Mean</h2>
          <div className="mt-4 space-y-3">
            {leakGuide.map((item) => (
              <p key={item}>{item}</p>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-[1.5rem] border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">Acceptance Criteria</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {walkthroughAcceptanceCriteria.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="mt-1 h-2 w-2 flex-none rounded-full bg-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="rounded-2xl bg-slate-950 px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.18em] text-white transition hover:bg-slate-800"
          >
            Back To Home
          </Link>
          <Link
            href="/students"
            className="rounded-2xl border border-slate-300 px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.18em] text-slate-900 transition hover:bg-slate-50 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-800"
          >
            Start Walkthrough
          </Link>
        </div>
      </div>
    </div>
  );
}