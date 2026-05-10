import Link from "next/link";
import {
  nated5Gates,
  nated5ExternalPrimaryEvidence,
  nated5GeneratedAt,
  nated5Manifest,
  nated5PastPaperMastery,
  nated5PublicArtifactHref,
  nated5Strategy,
  nated5SyllabusSource,
  type Nated5Gate,
} from "@/lib/nated5GateLibrary";

const topicStyles = {
  "Topic 1": "border-emerald-200 bg-emerald-50 text-emerald-950",
  "Topic 2": "border-blue-200 bg-blue-50 text-blue-950",
  "Topic 4": "border-amber-200 bg-amber-50 text-amber-950",
} as const;

const roleStyles = {
  primary: "bg-slate-950 text-white",
  support: "bg-amber-100 text-amber-900",
  assessment: "bg-red-100 text-red-800",
} as const;

function classificationCount(classification: string) {
  return nated5Manifest.filter((entry) => entry.classification === classification).length;
}

function GateCard({ gate }: { gate: Nated5Gate }) {
  const allSources = [
    ...gate.primarySources,
    ...gate.supportSources.slice(0, 2),
    ...gate.assessmentSources.slice(0, 2),
  ];

  return (
    <article
      id={gate.id}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ${topicStyles[gate.topic]}`}
        >
          {gate.topic}
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-slate-700 dark:bg-zinc-950 dark:text-slate-200">
          {gate.section}
        </span>
        <span className="rounded-full bg-slate-950 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-white">
          {gate.gateLabel}
        </span>
        <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-blue-900">
          Leak: {gate.leakCode}
        </span>
      </div>

      <h2 className="mt-4 text-2xl font-black tracking-tight text-slate-950 dark:text-white">
        {gate.learnerTitle}
      </h2>
      <p className="mt-2 border-l-4 border-amber-500 pl-3 text-sm leading-6 text-slate-700 dark:text-slate-200">
        {gate.syllabusFocus}
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr,0.9fr]">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            Source Snippet
          </div>
          <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
            {gate.primarySnippet.slice(0, 4).map((snippet) => (
              <li key={snippet}>{snippet}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            CBT Learner Task
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
            {gate.learnerTask}
          </p>
          <div className="mt-4 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            Lecturer Assessment
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
            {gate.lecturerAssessment}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div>
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            Evidence To Submit
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {gate.evidence.map((item) => (
              <span
                key={item}
                className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-200"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            ELIM Progression
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {gate.progression.map((item) => (
              <div
                key={item}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-zinc-800 dark:text-slate-200"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>

      {gate.dataFolders.length ? (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
          <div className="text-[11px] font-black uppercase tracking-[0.16em]">
            Data Folders Required
          </div>
          <p className="mt-2">{gate.dataFolders.join(", ")}</p>
        </div>
      ) : null}

      <div className="mt-5">
        <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
          Processed Source Map
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {allSources.map((source) => (
            <div
              key={`${gate.id}-${source.relative_path}`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-200"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold">{source.label}</span>
                <span
                  className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-[0.12em] ${roleStyles[source.role]}`}
                >
                  {source.role}
                </span>
              </div>
              <div className="mt-2 break-words text-xs text-slate-500">{source.relative_path}</div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function N5GatesPage() {
  const topic1Count = nated5Gates.filter((gate) => gate.topic === "Topic 1").length;
  const topic2Count = nated5Gates.filter((gate) => gate.topic === "Topic 2").length;
  const topic4Count = nated5Gates.filter((gate) => gate.topic === "Topic 4").length;
  const manifestCount = nated5Manifest.length;

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#fff7ed_48%,#f0fdfa_100%)] px-4 py-8 text-slate-950 dark:bg-zinc-950 dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="rounded-2xl border border-white bg-white/95 p-6 shadow-xl shadow-amber-100/50 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-xs font-black uppercase tracking-[0.2em] text-amber-700 dark:text-amber-300">
            Computer Practice N5 / Nated_5 Source-Led Gates
          </div>
          <div className="mt-4 grid gap-6 lg:grid-cols-[1.35fr,0.85fr] lg:items-end">
            <div>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
                Textbook snippets, CBT gates, lecturer-ready evidence
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-300">
                This page presents the Nated_5 textbook-driven path without exposing bulky
                uploaded source files to learners. Each gate shows the syllabus focus,
                a small source snippet, the learner task, lecturer assessment cue, leak
                identifier, evidence list, and ELIM 15 to ELIM 18 to Level 4/5 progression.
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Syllabus source: {nated5SyllabusSource}. Generated: {nated5GeneratedAt}.
                Strategy: {nated5Strategy}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-950">
                <div className="text-2xl font-black">{topic1Count}</div>
                <div className="text-xs font-bold uppercase tracking-[0.12em]">Topic 1 gates</div>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-blue-950">
                <div className="text-2xl font-black">{topic2Count}</div>
                <div className="text-xs font-bold uppercase tracking-[0.12em]">Topic 2 gates</div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
                <div className="text-2xl font-black">{topic4Count}</div>
                <div className="text-xs font-bold uppercase tracking-[0.12em]">Topic 4 gates</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-950">
                <div className="text-2xl font-black">{manifestCount}</div>
                <div className="text-xs font-bold uppercase tracking-[0.12em]">Files classified</div>
              </div>
              <div className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-purple-950">
                <div className="text-2xl font-black">{nated5ExternalPrimaryEvidence.length}</div>
                <div className="text-xs font-bold uppercase tracking-[0.12em]">Topic 4 evidence</div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 md:grid-cols-4">
          {[
            ["Read", "Open the extracted snippet and identify the exact concept or command clue."],
            ["Practise", "Use data folders only where the practical gate requires evidence."],
            ["Attempt", "Complete the evidence task without changing the source requirement."],
            ["Correct", "Use the leak code to assign a custom learning path before progression."],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-xl bg-slate-50 p-4 dark:bg-zinc-950">
              <div className="text-sm font-black uppercase tracking-[0.14em] text-slate-900 dark:text-white">
                {title}
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {detail}
              </p>
            </div>
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="grid gap-3 md:grid-cols-5">
            {(["primary", "support", "assessment", "data", "exclude"] as const).map((kind) => (
              <div key={kind} className="rounded-xl border border-slate-200 px-4 py-3 dark:border-zinc-800">
                <div className="text-2xl font-black">{classificationCount(kind)}</div>
                <div className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                  {kind}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              ["Learner HTML", nated5PublicArtifactHref("learner")],
              ["Lecturer DOCX", nated5PublicArtifactHref("lecturer")],
              ["Manifest MD", nated5PublicArtifactHref("manifest")],
              ["Critic Loop", nated5PublicArtifactHref("critic")],
              ["Exam Mastery Outline", nated5PublicArtifactHref("exam")],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className="rounded-full border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200"
              >
                {label}
              </a>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500">
            Jump To Gate
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {nated5Gates.map((gate) => (
              <a
                key={`jump-${gate.id}`}
                href={`#${gate.id}`}
                className="rounded-full border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200"
              >
                {gate.topic} {gate.section}
              </a>
            ))}
          </div>
        </section>

        <section className="mt-6 grid gap-5">
          {nated5Gates.map((gate) => (
            <GateCard key={gate.id} gate={gate} />
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-purple-200 bg-purple-50 p-5 text-purple-950 dark:border-purple-900/40 dark:bg-purple-950/20 dark:text-purple-200">
          <h2 className="text-xl font-black">Past Paper Mastery - Last Priority</h2>
          <p className="mt-2 text-sm leading-6">
            {nated5PastPaperMastery.questionTypeRule} Execution window:{" "}
            {nated5PastPaperMastery.executionWindow}.
          </p>
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={{ pathname: "/students", query: { subject: "n5" } }}
            className="rounded-xl bg-slate-950 px-5 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-white hover:bg-slate-800"
          >
            Open Student Access
          </Link>
          <Link
            href={{ pathname: "/admin" }}
            className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-slate-900 hover:bg-slate-50"
          >
            Lecturer Console
          </Link>
        </div>
      </div>
    </main>
  );
}
