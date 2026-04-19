import Link from "next/link";

const appFlow = [
  {
    title: "1. Student Access",
    detail:
      "The learner selects or creates a profile and locks it to the device. This protects identity and keeps the right results attached to the right student.",
  },
  {
    title: "2. Dashboard",
    detail:
      "The dashboard shows the active gate, readiness band, leak profile, and where intervention pressure should go next.",
  },
  {
    title: "3. Active Gate",
    detail:
      "The gate is the current scored activity. It should be completed before the learner jumps into more revision.",
  },
  {
    title: "4. Recovery",
    detail:
      "Recovery is targeted correction built from the latest leak pattern. It is not a separate generic revision page.",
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
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm font-semibold uppercase tracking-[0.28em] text-amber-600">
          Full App Guide
        </p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 dark:text-white">
          How This System Works
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-300">
          This app is an intervention loop, not a collection of unrelated pages. The
          correct order is student access, dashboard, active gate, then recovery. The
          purpose is to make weaknesses visible, repair them, and only then move to the
          next released gate.
        </p>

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
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">Mobile Use</h2>
          <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            <p>Open the menu first if you are unsure where you are in the workflow.</p>
            <p>Use the page guide inside the nav to understand the current page before scrolling.</p>
            <p>After each gate submission, go straight to recovery instead of restarting at the top of the app.</p>
          </div>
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
            Open Student Access
          </Link>
        </div>
      </div>
    </div>
  );
}
