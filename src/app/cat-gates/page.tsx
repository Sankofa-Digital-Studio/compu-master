"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  catFirstWave,
  catGates,
  catGeneratedAt,
  catPublicArtifactHref,
  catSourceRoot,
  catStrategy,
  catStudentAccessRule,
  type CatGate,
} from "@/lib/catGateLibrary";

const simulatorPanels = {
  "cat-gate-file-evidence": {
    label: "Guided CAT simulator",
    prompt: "Which proof action protects the mark before the application task is submitted?",
    choices: [
      "Capture the file path, metadata or screenshot evidence in the correct sequence.",
      "Submit the final file and hope the lecturer can infer the path.",
      "Rename files after submission if the output looks correct.",
    ],
    correctIndex: 0,
    feedback:
      "Correct: C01 protects part marks by making the evidence traceable before the application task is judged.",
  },
  "cat-gate-theory-pressure": {
    label: "Guided CAT simulator",
    prompt: "Which response style is strongest for a CAT Paper 2 scenario question?",
    choices: [
      "A one-word answer because theory should be short.",
      "A long list of related terms without scenario meaning.",
      "Term, scenario link, consequence, and mark-allocation control.",
    ],
    correctIndex: 2,
    feedback:
      "Correct: C06 needs CAT terminology, scenario application, consequence, and controlled mark allocation.",
  },
} as const;

function SimulatorPanel({ gate }: { gate: CatGate }) {
  const simulator = simulatorPanels[gate.id as keyof typeof simulatorPanels];
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [reflection, setReflection] = useState("");

  if (!simulator) return null;

  const selectedCorrect = selectedIndex === simulator.correctIndex;
  const reflectionReady = reflection.trim().split(/\s+/).filter(Boolean).length >= 10;

  return (
    <section
      aria-label={`${gate.learnerTitle} guided simulator`}
      className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950"
    >
      <div className="text-[11px] font-black uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
        {simulator.label}
      </div>
      <h3 className="mt-2 text-lg font-black text-slate-950 dark:text-white">
        {simulator.prompt}
      </h3>
      <div className="mt-3 grid gap-2">
        {simulator.choices.map((choice, index) => (
          <button
            key={choice}
            type="button"
            onClick={() => setSelectedIndex(index)}
            className={`rounded-lg border px-3 py-2 text-left text-sm font-semibold leading-6 transition ${
              selectedIndex === index
                ? "border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-100"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200"
            }`}
          >
            {choice}
          </button>
        ))}
      </div>
      <label className="mt-4 block text-sm font-bold text-slate-700 dark:text-slate-200">
        Evidence reflection
        <textarea
          value={reflection}
          onChange={(event) => setReflection(event.target.value)}
          className="mt-2 min-h-24 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm font-normal leading-6 text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          placeholder="Explain the CAT source clue, simulator decision, evidence check, and IED integration task."
        />
      </label>
      <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200">
        {selectedIndex === null
          ? "Choose a simulator action to reveal CAT feedback."
          : selectedCorrect
            ? simulator.feedback
            : "Leak detected: repeat the gate and name the evidence or theory command before release."}
      </div>
      <div className="mt-3 text-xs font-black uppercase tracking-[0.14em] text-slate-500">
        Simulator readiness: {selectedCorrect && reflectionReady ? "Ready for gate attempt" : "Needs CAT evidence control"}
      </div>
    </section>
  );
}

function GateCard({ gate }: { gate: CatGate }) {
  return (
    <article
      id={gate.id}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-emerald-950">
          {gate.gateLabel}
        </span>
        <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-blue-900">
          {gate.paper}
        </span>
        <span className="rounded-full bg-slate-950 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-white">
          Leak: {gate.leakCode}
        </span>
      </div>

      <h2 className="mt-4 text-2xl font-black tracking-tight text-slate-950 dark:text-white">
        {gate.learnerTitle}
      </h2>
      <p className="mt-2 border-l-4 border-emerald-500 pl-3 text-sm leading-6 text-slate-700 dark:text-slate-200">
        {gate.integrationFocus}
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr,0.95fr]">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            CAT source clues
          </div>
          <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
            {gate.primarySnippet.map((snippet) => (
              <li key={snippet}>{snippet}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            CBT gate task
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
            {gate.learnerTask}
          </p>
          <div className="mt-4 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            Lecturer evidence
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
            {gate.lecturerAssessment}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div>
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            Evidence to submit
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
            CBT to IED progression
          </div>
          <div className="mt-2 grid gap-2">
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

      <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
        <div className="text-[11px] font-black uppercase tracking-[0.16em]">
          Excellence layer
        </div>
        <ul className="mt-2 space-y-2">
          {gate.excellenceLayer.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <SimulatorPanel gate={gate} />
    </article>
  );
}

export default function CatGatesPage() {
  const gateTabs = useMemo(
    () =>
      catGates.map((gate) => ({
        id: gate.id,
        title: gate.gateLabel,
        gate,
      })),
    []
  );
  const [activeGateId, setActiveGateId] = useState(gateTabs[0]?.id ?? "");
  const activeGate =
    gateTabs.find((group) => group.id === activeGateId)?.gate ?? catGates[0];

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#eefaf4_48%,#fff7ed_100%)] px-4 py-8 text-slate-950 dark:bg-zinc-950 dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="rounded-2xl border border-white bg-white/95 p-6 shadow-xl shadow-emerald-100/50 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            CAT NSC / Source-Led Intervention Gates
          </div>
          <div className="mt-4 grid gap-6">
            <div>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
                CAT Guided Gates For Evidence And Theory Pressure
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-300">
                Use the first CAT gates as controlled practice: source clue, guided simulator,
                evidence reflection, leak identifier, then IED integration task.
              </p>
              <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-500">
                {catStrategy} First wave: {catFirstWave}. Source root: {catSourceRoot}.
                Generated: {catGeneratedAt}. {catStudentAccessRule}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {gateTabs.map(({ id, title, gate }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveGateId(id)}
                  className={`rounded-xl border px-4 py-3 text-left transition ${
                    activeGateId === id
                      ? "border-emerald-400 bg-emerald-50 text-emerald-950 dark:border-emerald-500/70 dark:bg-emerald-950/30 dark:text-emerald-100"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-200 dark:hover:bg-zinc-900"
                  }`}
                >
                  <div className="text-lg font-black">{title}</div>
                  <div className="mt-1 text-xs font-bold uppercase tracking-[0.12em]">
                    {gate.leakCode}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 md:grid-cols-4">
          {[
            ["Read", "Locate the CAT source clue and mark trap before acting."],
            ["Simulate", "Use the guided decision panel to expose the leak."],
            ["Prove", "Write evidence reflection before the gate attempt."],
            ["Integrate", "Connect the result to an IED integration task."],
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

        <section className="mt-6">
          <GateCard gate={activeGate} />
        </section>

        <section className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 md:grid-cols-4">
          <Link
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-900 transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            href="/exam?subject=cat"
          >
            Open CAT Exam Gate
          </Link>
          <a
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-900 transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            href={catPublicArtifactHref("learner")}
          >
            Learner HTML Pack
          </a>
          <a
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-900 transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            href={catPublicArtifactHref("lecturer")}
          >
            Lecturer DOCX Pack
          </a>
          <a
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-900 transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            href={catPublicArtifactHref("manifest")}
          >
            CAT Manifest
          </a>
        </section>
      </div>
    </main>
  );
}
