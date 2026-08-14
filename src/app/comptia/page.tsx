import Link from "next/link";
import ComptiaModuleOneMission from "@/components/ComptiaModuleOneMission";
import ComptiaModuleTwoMission from "@/components/ComptiaModuleTwoMission";
import ComptiaModuleThreeMission from "@/components/ComptiaModuleThreeMission";
import ComptiaModuleFiveMission from "@/components/ComptiaModuleFiveMission";
import ComptiaModuleSixMission from "@/components/ComptiaModuleSixMission";
import ComptiaProgressAccordion from "@/components/ComptiaProgressAccordion";

const moduleReadiness = [
  ["Module 1", "IT specialist role and troubleshooting methodology", "Onboarding ready"],
  ["Module 2", "Network types, environments, and evidence-led classification", "Onboarding ready"],
  ["Module 3", "Internal components and hardware troubleshooting logic", "Onboarding ready"],
  ["Module 4", "Source pack present; structured learning artefacts incomplete", "Lecturer review"],
  ["Module 5", "Access points and infrastructure-mode reasoning", "Onboarding ready"],
  ["Module 6", "Internet connection types and modem reasoning", "Onboarding ready"],
  ["Modules 7–9", "Resources are incomplete", "Not released"],
] as const;

export default function ComptiaOnboardingPage() {
  return (
    <main className="sankofa-route-page min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <section className="sankofa-route-hero mx-auto max-w-5xl rounded-[2rem] border p-6 sm:p-10">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">CompTIA A+ 220-1201</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-amber-50">Foundation onboarding preview</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-amber-100/75">Start with technician reasoning: observable evidence, safe troubleshooting, and network classification. This route releases only reviewed practice; it does not claim examination readiness or a credential.</p>
        <div className="mt-6 rounded-2xl border border-amber-400/30 bg-black/30 p-5"><h2 className="text-lg font-black text-amber-50">Your current mission</h2><p className="mt-2 text-sm leading-6 text-amber-100/75">Complete the two controlled reasoning missions. Each asks you to justify a decision rather than memorise a label.</p><div className="mt-4 flex flex-col gap-3 sm:flex-row"><a href="#module-two" className="rounded-xl bg-amber-500 px-5 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-slate-950 hover:bg-amber-400">Start Module 2</a><Link href="/" className="rounded-xl border border-amber-400/50 px-5 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-amber-100 hover:bg-amber-500/10">Back to learning paths</Link></div></div>
      </section>
      <ComptiaModuleOneMission />
      <div id="module-two"><ComptiaModuleTwoMission /></div>
      <ComptiaModuleThreeMission />
      <ComptiaModuleFiveMission />
      <ComptiaModuleSixMission />
      <ComptiaProgressAccordion missions={[{ code: "M01", title: "Think like a technician", status: "Ready" }, { code: "M02", title: "Network classification", status: "Ready" }, { code: "M03", title: "Hardware reasoning", status: "Ready" }, { code: "M05", title: "Access points", status: "Ready" }, { code: "M06.1.1", title: "Internet connections", status: "Ready" }]} />
      <section id="module-map" className="mx-auto mt-8 max-w-5xl rounded-[2rem] border border-amber-400/25 bg-black/35 p-6 sm:p-8"><h2 className="text-2xl font-black text-amber-50">Resource readiness map</h2><p className="mt-2 text-sm leading-6 text-amber-100/70">Only reviewed material is released into learner activities.</p><div className="mt-6 grid gap-3 sm:grid-cols-2">{moduleReadiness.map(([module, topic, status]) => <article key={module} className="rounded-2xl border border-amber-400/20 bg-black/25 p-5"><div className="text-xs font-black uppercase tracking-[0.16em] text-amber-300">{module}</div><h3 className="mt-2 font-bold text-amber-50">{topic}</h3><p className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-black uppercase tracking-[0.14em] ${status === "Onboarding ready" ? "bg-emerald-400/15 text-emerald-200" : status === "Not released" ? "bg-red-400/15 text-red-200" : "bg-amber-400/15 text-amber-200"}`}>{status}</p></article>)}</div></section>
    </main>
  );
}
