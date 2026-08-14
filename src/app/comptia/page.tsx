import Link from "next/link";
import ComptiaModuleOneMission from "@/components/ComptiaModuleOneMission";

const moduleReadiness = [
  ["Module 1", "IT specialist role and troubleshooting methodology", "Onboarding ready"],
  ["Module 2", "Core hardware foundations", "Onboarding ready"],
  ["Module 3", "Hardware and power concepts", "Review in progress"],
  ["Module 4", "Source pack present; structured learning artefacts incomplete", "Lecturer review"],
  ["Module 5", "Wireless and access points", "Review in progress"],
  ["Module 6", "Internet connectivity", "Review in progress"],
  ["Modules 7–9", "Resources are incomplete", "Not released"],
] as const;

export default function ComptiaOnboardingPage() {
  return (
    <main className="sankofa-route-page min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <section className="sankofa-route-hero mx-auto max-w-5xl rounded-[2rem] border p-6 sm:p-10">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-300">CompTIA A+ 220-1201</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-amber-50">Foundation onboarding preview</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-amber-100/75">
          Start with the IT specialist role, safe troubleshooting method, and the evidence habits needed for technical support. This preview opens the route without presenting unfinished modules as certification-ready content.
        </p>
        <div className="mt-6 rounded-2xl border border-amber-400/30 bg-black/30 p-5">
          <h2 className="text-lg font-black text-amber-50">Your first mission</h2>
          <p className="mt-2 text-sm leading-6 text-amber-100/75">Understand the role of an IT specialist, then practise the troubleshooting method before attempting any lab task.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <a href="#module-map" className="rounded-xl bg-amber-500 px-5 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-slate-950 hover:bg-amber-400">View onboarding map</a>
            <Link href="/" className="rounded-xl border border-amber-400/50 px-5 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-amber-100 hover:bg-amber-500/10">Back to learning paths</Link>
          </div>
        </div>
      </section>

      <ComptiaModuleOneMission />

      <section id="module-map" className="mx-auto mt-8 max-w-5xl rounded-[2rem] border border-amber-400/25 bg-black/35 p-6 sm:p-8">
        <h2 className="text-2xl font-black text-amber-50">Resource readiness map</h2>
        <p className="mt-2 text-sm leading-6 text-amber-100/70">Only reviewed material will be released into learner activities. No examination readiness, completion claim, or learner credential is implied by this preview.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {moduleReadiness.map(([module, topic, status]) => (
            <article key={module} className="rounded-2xl border border-amber-400/20 bg-black/25 p-5">
              <div className="text-xs font-black uppercase tracking-[0.16em] text-amber-300">{module}</div>
              <h3 className="mt-2 font-bold text-amber-50">{topic}</h3>
              <p className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-black uppercase tracking-[0.14em] ${status === "Onboarding ready" ? "bg-emerald-400/15 text-emerald-200" : status === "Not released" ? "bg-red-400/15 text-red-200" : "bg-amber-400/15 text-amber-200"}`}>{status}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
