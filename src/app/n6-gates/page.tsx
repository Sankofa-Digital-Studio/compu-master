"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  nated6ReadyGates,
  nated6StagedGates,
  nated6GeneratedAt,
  nated6PastPaperMastery,
  nated6PublicArtifactHref,
  nated6SyllabusSource,
  nated6Strategy,
  type Nated6Gate,
} from "@/lib/nated6GateLibrary";

const moduleStyles = {
  "module-2": "border-emerald-200 bg-emerald-50 text-emerald-950",
  "module-3": "border-sky-200 bg-sky-50 text-sky-950",
  "module-4": "border-amber-200 bg-amber-50 text-amber-950",
  "module-5": "border-rose-200 bg-rose-50 text-rose-950",
} as const;

const simulatorPanels = {
  "n6-module2-source": {
    label: "Formula Recovery Simulator",
    prompt: "Which action proves the workbook is controlled before release?",
    choices: [
      "Choose the function family, check the output, then explain the cell evidence.",
      "Type the final answer manually and move to the next question.",
      "Format the table first because layout proves the formula is correct.",
    ],
    correctIndex: 0,
    feedback:
      "Correct: Module 2 recovery must prove function choice, workbook evidence, and output control.",
  },
  "n6-module3-answer-engine": {
    label: "Theory Answer Builder",
    prompt: "Which answer structure is examiner-ready?",
    choices: [
      "Term only, then a memorised definition.",
      "Term, scenario meaning, and consequence in one linked paragraph.",
      "A long paragraph listing every related theory word.",
    ],
    correctIndex: 1,
    feedback:
      "Correct: Module 3 needs term, scenario meaning, and consequence, not isolated recall.",
  },
  "n6-module4-command-sim": {
    label: "Command/System Software Simulator",
    prompt: "Which response controls command risk?",
    choices: [
      "Run the command first, then decide what it probably did.",
      "Name the command, predict safe output, and explain the system software consequence.",
      "Pick any familiar utility because all system tools solve the same problem.",
    ],
    correctIndex: 1,
    feedback:
      "Correct: Module 4 requires command choice, safe output prediction, and consequence checking.",
  },
  "n6-module5-security": {
    label: "Security Prevention Gate",
    prompt: "Which security answer is markable?",
    choices: [
      "Be careful online.",
      "Use antivirus because viruses are bad.",
      "Identify the risk, match the prevention control, and use precise technical wording.",
    ],
    correctIndex: 2,
    feedback:
      "Correct: Module 5 marks risk recognition, prevention fit, and technical wording.",
  },
} as const;

function SimulatorPanel({ gate }: { gate: Nated6Gate }) {
  const simulator = simulatorPanels[gate.id as keyof typeof simulatorPanels];
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [reflection, setReflection] = useState("");

  if (!simulator) {
    return null;
  }

  const selectedCorrect = selectedIndex === simulator.correctIndex;
  const reflectionReady = reflection.trim().split(/\s+/).filter(Boolean).length >= 8;

  return (
    <section
      aria-label={`${gate.moduleTitle} interactive simulator`}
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
          placeholder="Explain the source clue, decision, and evidence check."
        />
      </label>
      <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200">
        {selectedIndex === null ? (
          "Choose an action to reveal the simulator feedback."
        ) : selectedCorrect ? (
          simulator.feedback
        ) : (
          "Leak detected: repeat the gate and explain the source clue before release."
        )}
      </div>
      <div className="mt-3 text-xs font-black uppercase tracking-[0.14em] text-slate-500">
        Simulator readiness: {selectedCorrect && reflectionReady ? "Ready for gate attempt" : "Needs evidence control"}
      </div>
    </section>
  );
}

function GateCard({ gate }: { gate: Nated6Gate }) {
  return (
    <article
      id={gate.id}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] ${
            moduleStyles[gate.moduleId as keyof typeof moduleStyles] ??
            "border-slate-200 bg-slate-50 text-slate-900"
          }`}
        >
          {gate.moduleTitle}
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
      <p className="mt-2 border-l-4 border-emerald-500 pl-3 text-sm leading-6 text-slate-700 dark:text-slate-200">
        {gate.integrationFocus}
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr,0.95fr]">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            Source-Led Clue
          </div>
          <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
            {gate.primarySnippet.slice(0, 4).map((snippet) => (
              <li key={snippet}>{snippet}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            CBT Gate Task
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
            {gate.learnerTask}
          </p>
          <div className="mt-4 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            Lecturer Evidence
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
            NATED Progression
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

      <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
        <div className="text-[11px] font-black uppercase tracking-[0.16em]">
          Excellence Layer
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

export default function N6GatesPage() {
  const moduleGroups = useMemo(
    () =>
      nated6ReadyGates.map((gate) => ({
        id: gate.moduleId,
        title: gate.moduleTitle,
        gate,
      })),
    []
  );
  const [activeModuleId, setActiveModuleId] = useState(moduleGroups[0]?.id ?? "");
  const activeGate =
    moduleGroups.find((group) => group.id === activeModuleId)?.gate;

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#ecfeff_45%,#fff7ed_100%)] px-4 py-8 text-slate-950 dark:bg-zinc-950 dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="rounded-2xl border border-white bg-white/95 p-6 shadow-xl shadow-cyan-100/50 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-xs font-black uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            Computer Practice N6 / Source-Led Intervention Gates
          </div>
          <div className="mt-4 grid gap-6">
            <div>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
                {activeGate ? "N6 Live Gates For Recovery And Exam Execution" : "N6 Source Packs Staged For Verification"}
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-300">
                {activeGate
                  ? "Use each module gate as a controlled CBT route: source clue, evidence submission, lecturer check, leak code, then custom recovery before the next gate is released."
                  : `${nated6StagedGates.length} source-led module gates are documented for lecturers but withheld from learners until every referenced source is supplied and hashed.`}
              </p>
              <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-500">
                {nated6Strategy} Syllabus source: {nated6SyllabusSource}. Generated:{" "}
                {nated6GeneratedAt}.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              {moduleGroups.map(({ id, title, gate }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveModuleId(id)}
                  className={`rounded-xl border px-4 py-3 text-left transition ${
                    activeModuleId === id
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
            ["Read", "Locate the source clue and examiner trap before answering."],
            ["Execute", "Complete the task under CBT timing and evidence discipline."],
            ["Mark", "Check the evidence list and leak code against the marking script."],
            ["Route", "Assign recovery only after the leak is named and explained."],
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

        {activeGate ? (
          <section className="mt-6">
            <GateCard gate={activeGate} />
          </section>
        ) : (
          <section className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-950" role="status">
            <h2 className="text-xl font-black">No source-led N6 gate is live yet</h2>
            <p className="mt-2 text-sm leading-6">The existing core N6 pathway remains available. These additional module gates will appear only after source verification succeeds.</p>
          </section>
        )}

        <section className="mt-6 rounded-2xl border border-purple-200 bg-purple-50 p-5 text-purple-950 dark:border-purple-900/40 dark:bg-purple-950/20 dark:text-purple-200">
          <h2 className="text-xl font-black">Past Paper Mastery - Last Priority</h2>
          <p className="mt-2 text-sm leading-6">
            {nated6PastPaperMastery.questionTypeRule} Execution window:{" "}
            {nated6PastPaperMastery.executionWindow}.
          </p>
        </section>

        <section className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 md:grid-cols-4">
          <Link
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-900 transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            href="/exam?subject=n6"
          >
            Open N6 Exam Gate
          </Link>
          <Link
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-900 transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            href="/resources/nated6-learner-gates"
          >
            Learner HTML Pack
          </Link>
          <a
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-900 transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            href={nated6PublicArtifactHref("lecturer")}
          >
            Lecturer DOCX Pack
          </a>
          <a
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-black text-slate-900 transition hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-white"
            href={nated6PublicArtifactHref("exam")}
          >
            Exam Mastery Outline
          </a>
        </section>
      </div>
    </main>
  );
}
