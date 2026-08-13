type LearningJourneyProps = {
  activeStage: "baseline" | "gate" | "recovery" | "proof" | "release";
  blocked?: boolean;
};

const stages = [
  { id: "baseline", label: "Baseline" },
  { id: "gate", label: "Active gate" },
  { id: "recovery", label: "Recovery" },
  { id: "proof", label: "Proof" },
  { id: "release", label: "Release" },
] as const;

export default function LearningJourney({ activeStage, blocked = false }: LearningJourneyProps) {
  const activeIndex = stages.findIndex((stage) => stage.id === activeStage);

  return (
    <ol aria-label="Learning journey" className="grid gap-2 sm:grid-cols-5">
      {stages.map((stage, index) => {
        const state = index < activeIndex ? "complete" : index === activeIndex ? "active" : "pending";
        return (
          <li key={stage.id} className={`rounded-xl border px-3 py-3 ${state === "complete" ? "border-emerald-400/40 bg-emerald-950/30 text-emerald-100" : state === "active" ? "border-amber-400 bg-amber-500/15 text-amber-50" : "border-amber-400/20 bg-black/25 text-amber-100/60"}`}>
            <div className="text-[10px] font-black uppercase tracking-[0.16em]">{state === "complete" ? "Complete" : state === "active" ? blocked ? "Blocked" : "Now" : "Later"}</div>
            <div className="mt-1 text-sm font-bold">{stage.label}</div>
          </li>
        );
      })}
    </ol>
  );
}
