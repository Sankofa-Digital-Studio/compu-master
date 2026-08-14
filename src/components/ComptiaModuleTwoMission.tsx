"use client";

import { useMemo, useState } from "react";
import { comptiaModuleTwoPublic } from "@/lib/comptiaModuleTwoContent";
import { markComptiaMissionComplete } from "@/components/ComptiaProgressAccordion";

type Feedback = { correct: boolean; eliminatedClosestDistractor: boolean; clue: string; recovery: string; leak: string; integrityTag: string; integrityNotice: string };

export default function ComptiaModuleTwoMission() {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectedId, setRejectedId] = useState<string | null>(null);
  const [reflection, setReflection] = useState<(typeof comptiaModuleTwoPublic.reflectionLabels)[number] | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [status, setStatus] = useState<"idle" | "checking" | "failure">("idle");
  const scenario = comptiaModuleTwoPublic.scenarios[scenarioIndex];
  const completedCount = useMemo(() => scenarioIndex + (feedback ? 1 : 0), [scenarioIndex, feedback]);

  async function checkReasoning() {
    if (!selectedId || !rejectedId || !reflection) return;
    setStatus("checking");
    setFeedback(null);
    try {
      const response = await fetch("/api/comptia/module-two", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scenarioId: scenario.id, selectedId, rejectedId }),
      });
      const payload = await response.json() as Feedback & { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Unable to check this reasoning.");
      setFeedback(payload);
      if (payload.correct && payload.eliminatedClosestDistractor) markComptiaMissionComplete("M02");
      setStatus("idle");
    } catch {
      setStatus("failure");
    }
  }

  function continueMission() {
    if (scenarioIndex + 1 >= comptiaModuleTwoPublic.scenarios.length) return;
    setScenarioIndex((value) => value + 1);
    setSelectedId(null);
    setRejectedId(null);
    setReflection(null);
    setFeedback(null);
    setStatus("idle");
  }

  return (
    <section className="mx-auto mt-8 max-w-5xl rounded-[2rem] border border-amber-400/30 bg-black/35 p-6 sm:p-8" aria-labelledby="module-two-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">Module 2 controlled mission</p><h2 id="module-two-title" className="mt-2 text-2xl font-black text-amber-50">{comptiaModuleTwoPublic.title}</h2><p className="mt-3 max-w-3xl text-sm leading-6 text-amber-100/75">{comptiaModuleTwoPublic.objective}</p></div>
        <p className="rounded-full border border-amber-400/30 px-3 py-2 text-xs font-black uppercase tracking-[0.14em] text-amber-200">{completedCount}/{comptiaModuleTwoPublic.scenarios.length} scenarios</p>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-4">{comptiaModuleTwoPublic.filters.map((filter) => <div key={filter} className="rounded-xl border border-amber-400/20 bg-black/25 px-3 py-2 text-center text-xs font-black uppercase tracking-[0.14em] text-amber-100">{filter}</div>)}</div>
      <fieldset className="mt-6"><legend className="text-base font-bold text-amber-50">{scenario.prompt}</legend><div className="mt-4 grid gap-3 sm:grid-cols-2">{scenario.choices.map((choice) => <button key={choice.id} type="button" onClick={() => { setSelectedId(choice.id); setFeedback(null); }} className={`rounded-xl border px-4 py-4 text-left text-sm font-semibold transition ${selectedId === choice.id ? "border-amber-300 bg-amber-500/15 text-amber-50" : "border-amber-400/20 bg-black/25 text-amber-100 hover:bg-amber-500/10"}`}>{choice.label}</button>)}</div></fieldset>
      <fieldset className="mt-6"><legend className="text-sm font-bold text-amber-50">Reject the closest distractor</legend><p className="mt-1 text-sm text-amber-100/70">Choose the answer that is most tempting but does not fit the controlling clue.</p><div className="mt-3 flex flex-wrap gap-2">{scenario.choices.filter((choice) => choice.id !== selectedId).map((choice) => <button key={choice.id} type="button" onClick={() => { setRejectedId(choice.id); setFeedback(null); }} className={`rounded-full border px-4 py-2 text-xs font-black uppercase tracking-[0.14em] ${rejectedId === choice.id ? "border-amber-300 bg-amber-400 text-slate-950" : "border-amber-400/30 text-amber-100 hover:bg-amber-500/10"}`}>{choice.label}</button>)}</div></fieldset>
      <fieldset className="mt-6"><legend className="text-sm font-bold text-amber-50">How did you reach your answer?</legend><div className="mt-3 flex flex-wrap gap-2">{comptiaModuleTwoPublic.reflectionLabels.map((label) => <button key={label} type="button" onClick={() => setReflection(label)} className={`rounded-full border px-4 py-2 text-xs font-black uppercase tracking-[0.14em] ${reflection === label ? "border-amber-300 bg-amber-400 text-slate-950" : "border-amber-400/30 text-amber-100 hover:bg-amber-500/10"}`}>{label}</button>)}</div></fieldset>
      <div className="mt-6 flex flex-wrap items-center gap-3"><button type="button" disabled={!selectedId || !rejectedId || !reflection || status === "checking"} onClick={checkReasoning} className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-black uppercase tracking-[0.14em] text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50">{status === "checking" ? "Checking reasoning…" : "Check my reasoning"}</button>{status === "checking" ? <div className="h-2 w-36 overflow-hidden rounded-full bg-amber-100/15" role="progressbar" aria-label="Checking reasoning"><div className="h-full w-2/3 animate-pulse rounded-full bg-amber-300" /></div> : null}</div>
      {status === "failure" ? <p role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-950/25 p-4 text-sm text-red-100">We could not check your reasoning. Your selection is still here—try again when the connection is available.</p> : null}
      {feedback ? <div role="status" className={`mt-5 rounded-2xl border p-5 ${feedback.correct && feedback.eliminatedClosestDistractor ? "border-emerald-400/40 bg-emerald-950/30 text-emerald-100" : "border-amber-400/35 bg-amber-950/20 text-amber-100"}`}><p className="font-black">{feedback.correct && feedback.eliminatedClosestDistractor ? "Strong evidence-led reasoning." : "Pause and recover your reasoning."}</p><p className="mt-2 text-sm leading-6">{feedback.correct ? feedback.clue : feedback.recovery}</p><p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] opacity-75">Focus: {feedback.leak.replaceAll("_", " ")} · {reflection} reflection</p><p className="mt-2 text-xs opacity-65">{feedback.integrityNotice} Tag: {feedback.integrityTag}</p>{scenarioIndex + 1 < comptiaModuleTwoPublic.scenarios.length ? <button type="button" onClick={continueMission} className="mt-4 rounded-xl border border-current px-4 py-2 text-xs font-black uppercase tracking-[0.14em]">Continue to next scenario</button> : <p className="mt-4 text-sm font-bold">Module 2 practice complete. Review the environment clues below, then await lecturer release for the next learning task.</p>}</div> : null}
      <div className="mt-7 grid gap-3 sm:grid-cols-3">{comptiaModuleTwoPublic.environments.map((environment) => <article key={environment.id} className="rounded-xl border border-amber-400/20 bg-black/25 p-4"><h3 className="font-black text-amber-50">{environment.label}</h3><p className="mt-2 text-sm leading-6 text-amber-100/70">{environment.clue}</p></article>)}</div>
    </section>
  );
}

