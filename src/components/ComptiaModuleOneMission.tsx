"use client";

import { useState } from "react";
import { comptiaModuleOne, type ComptiaOnboardingLeak } from "@/lib/comptiaAplusOnboarding";

export default function ComptiaModuleOneMission() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reflection, setReflection] = useState<(typeof comptiaModuleOne.reflectionLabels)[number] | null>(null);
  const selected = comptiaModuleOne.scenario.choices.find((choice) => choice.id === selectedId) ?? null;
  const leak = selected?.leak as ComptiaOnboardingLeak | undefined;

  return (
    <section className="mt-8 rounded-[2rem] border border-amber-400/30 bg-black/35 p-6 sm:p-8">
      <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">Module 1 controlled mission</p>
      <h2 className="mt-2 text-2xl font-black text-amber-50">{comptiaModuleOne.title}</h2>
      <p className="mt-3 text-sm leading-6 text-amber-100/75">{comptiaModuleOne.objective}</p>
      <ol className="mt-5 grid gap-2 sm:grid-cols-2">
        {comptiaModuleOne.steps.map((step, index) => <li key={step} className="rounded-xl border border-amber-400/20 bg-black/25 px-4 py-3 text-sm text-amber-100"><span className="mr-2 font-black text-amber-300">{index + 1}.</span>{step}</li>)}
      </ol>
      <fieldset className="mt-6">
        <legend className="font-bold text-amber-50">{comptiaModuleOne.scenario.prompt}</legend>
        <div className="mt-4 grid gap-3">
          {comptiaModuleOne.scenario.choices.map((choice) => <button key={choice.id} type="button" onClick={() => setSelectedId(choice.id)} className={`rounded-xl border px-4 py-4 text-left text-sm font-semibold transition ${selectedId === choice.id ? "border-amber-300 bg-amber-500/15 text-amber-50" : "border-amber-400/20 bg-black/25 text-amber-100 hover:bg-amber-500/10"}`}>{choice.label}</button>)}
        </div>
      </fieldset>
      {selected ? <div className={`mt-5 rounded-2xl border p-4 ${selected.correct ? "border-emerald-400/40 bg-emerald-950/30 text-emerald-100" : "border-amber-400/35 bg-amber-950/20 text-amber-100"}`}><p className="font-black">{selected.correct ? "Correct: evidence before configuration." : "Pause and recover your reasoning."}</p><p className="mt-2 text-sm leading-6">{selected.correct ? "The absent link light points to the physical connection. Check the cable and switch port before DNS or software changes." : comptiaModuleOne.recovery[leak!]}</p></div> : null}
      <fieldset className="mt-5">
        <legend className="text-sm font-bold text-amber-50">How did you reach your answer?</legend>
        <div className="mt-3 flex flex-wrap gap-2">{comptiaModuleOne.reflectionLabels.map((label) => <button key={label} type="button" onClick={() => setReflection(label)} className={`rounded-full border px-4 py-2 text-xs font-black uppercase tracking-[0.14em] ${reflection === label ? "border-amber-300 bg-amber-400 text-slate-950" : "border-amber-400/30 text-amber-100 hover:bg-amber-500/10"}`}>{label}</button>)}</div>
      </fieldset>
      {reflection ? <p className="mt-4 text-sm text-amber-100/75">{reflection === "Guessed" ? "Good catch. Re-read the clue and explain why one wrong option is out of sequence before trying again." : reflection === "Inferred" ? "Name the clue that supported your inference. Evidence must lead the action." : "Test your knowledge: explain why DNS is not the first action in this scenario."}</p> : null}
    </section>
  );
}
