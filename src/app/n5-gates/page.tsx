"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  nated5ReadyGates,
  nated5StagedGates,
  nated5GeneratedAt,
  nated5PastPaperMastery,
  nated5SyllabusSource,
  type Nated5Gate,
} from "@/lib/nated5GateLibrary";

const topicOrder = ["Topic 1", "Topic 2", "Topic 3", "Topic 4", "Topic 5"] as const;

const topicStyles = {
  "Topic 1": "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-500/50 dark:bg-emerald-950/60 dark:text-emerald-100",
  "Topic 2": "border-blue-200 bg-blue-50 text-blue-950 dark:border-blue-500/50 dark:bg-blue-950/60 dark:text-blue-100",
  "Topic 4": "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-500/50 dark:bg-amber-950/60 dark:text-amber-100",
  "Topic 5": "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-500/50 dark:bg-rose-950/60 dark:text-rose-100",
} as const;

function GateCard({ gate }: { gate: Nated5Gate }) {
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

      {gate.dataFolders.length ? (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
          <div className="text-[11px] font-black uppercase tracking-[0.16em]">
            Data Folders Required
          </div>
          <p className="mt-2">{gate.dataFolders.join(", ")}</p>
        </div>
      ) : null}

    </article>
  );
}

export default function N5GatesPage() {
  const topic1Count = nated5ReadyGates.filter((gate) => gate.topic === "Topic 1").length;
  const topic2Count = nated5ReadyGates.filter((gate) => gate.topic === "Topic 2").length;
  const topic4Count = nated5ReadyGates.filter((gate) => gate.topic === "Topic 4").length;
  const topicJumpGroups = useMemo(
    () =>
      topicOrder.map((topic) => ({
      topic,
      gates: nated5ReadyGates.filter((gate) => gate.topic === topic),
      })),
    []
  );
  const [activeTopic, setActiveTopic] = useState<(typeof topicOrder)[number]>("Topic 1");
  const activeTopicIndex = topicOrder.indexOf(activeTopic);
  const activeGroup = topicJumpGroups.find((group) => group.topic === activeTopic);
  const activeTopicGates = activeGroup?.gates ?? [];
  const [activeGateId, setActiveGateId] = useState(
    activeTopicGates[0]?.id ?? nated5ReadyGates[0]?.id ?? ""
  );
  const activeGate =
    activeTopicGates.find((gate) => gate.id === activeGateId) ?? activeTopicGates[0];
  const activeGateIndex = activeGate
    ? activeTopicGates.findIndex((gate) => gate.id === activeGate.id)
    : -1;

  const selectTopic = (topic: (typeof topicOrder)[number]) => {
    const nextGates = topicJumpGroups.find((group) => group.topic === topic)?.gates ?? [];
    setActiveTopic(topic);
    setActiveGateId(nextGates[0]?.id ?? "");
  };

  const selectTopicByOffset = (offset: number) => {
    const nextTopic = topicOrder[Math.min(topicOrder.length - 1, Math.max(0, activeTopicIndex + offset))];
    selectTopic(nextTopic);
  };

  const selectGateByOffset = (offset: number) => {
    if (activeGateIndex < 0) return;
    const nextGate =
      activeTopicGates[
        Math.min(activeTopicGates.length - 1, Math.max(0, activeGateIndex + offset))
      ];
    if (nextGate) {
      setActiveGateId(nextGate.id);
    }
  };

  return (
    <main className="sankofa-route-page min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="rounded-2xl border border-white bg-white/95 p-6 shadow-xl shadow-amber-100/50 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-xs font-black uppercase tracking-[0.2em] text-amber-700 dark:text-amber-300">
            Computer Practice N5 / Nated_5 Source-Led Gates
          </div>
          <div className="mt-4 grid gap-6">
            <div>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
                N5 Gates For Today&apos;s Practice
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-300">
                Open the gate that matches your current route, read the small source clue,
                complete the learner task, and submit the evidence listed on the card. The
                lecturer-only files stay out of this view. {nated5StagedGates.length} source-led gates remain staged until missing evidence is supplied.
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Syllabus source: {nated5SyllabusSource}. Generated: {nated5GeneratedAt}.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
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
          <div className="text-[11px] font-black uppercase tracking-[0.18em] text-slate-500">
            Topic Navigator
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-5">
            {topicJumpGroups.map((group) => (
              <button
                key={group.topic}
                type="button"
                onClick={() => selectTopic(group.topic)}
                className={`rounded-lg border p-4 text-left transition ${
                  activeTopic === group.topic
                    ? "border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-500/70 dark:bg-amber-950/30 dark:text-amber-100"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-200 dark:hover:bg-zinc-900"
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-black uppercase tracking-[0.14em]">
                    {group.topic}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {group.gates.length || "Staged"}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="text-sm font-black uppercase tracking-[0.14em] text-slate-950 dark:text-white">
                  {activeTopic} Sections
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {activeTopicGates.length
                    ? "Choose one section at a time to keep the page focused."
                    : "This topic is staged and has no live gate cards yet."}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => selectTopicByOffset(-1)}
                  disabled={activeTopicIndex === 0}
                  className="rounded-md border border-slate-300 px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-slate-200"
                >
                  Prev Topic
                </button>
                <button
                  type="button"
                  onClick={() => selectTopicByOffset(1)}
                  disabled={activeTopicIndex === topicOrder.length - 1}
                  className="rounded-md border border-slate-300 px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-slate-200"
                >
                  Next Topic
                </button>
              </div>
            </div>

            {activeTopicGates.length ? (
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {activeTopicGates.map((gate) => (
                  <button
                    key={`section-${gate.id}`}
                    type="button"
                    onClick={() => setActiveGateId(gate.id)}
                    className={`rounded-md border px-3 py-2 text-left text-sm font-semibold ${
                      activeGate?.id === gate.id
                        ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200"
                    }`}
                  >
                    {gate.section}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="mt-6">
          {activeGate ? (
            <>
              <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => selectGateByOffset(-1)}
                  disabled={activeGateIndex <= 0}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200"
                >
                  Prev Section
                </button>
                <div className="col-span-2 text-center text-sm font-bold text-slate-500 sm:order-none sm:col-auto">
                  {activeTopic} / {activeGate.section}
                </div>
                <button
                  type="button"
                  onClick={() => selectGateByOffset(1)}
                  disabled={activeGateIndex >= activeTopicGates.length - 1}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200"
                >
                  Next Section
                </button>
              </div>
              <GateCard key={activeGate.id} gate={activeGate} />
            </>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-slate-700 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-200">
              Select another topic to view live gates.
            </div>
          )}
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
