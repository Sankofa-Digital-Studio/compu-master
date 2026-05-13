import Link from "next/link";

const registerSteps = [
  "Confirm the correct learning path before class starts.",
  "Lock the learner profile using the private access code.",
  "Use the dashboard and active gate activity as the learning record for the session.",
];

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#fff7ed_0%,#f8fafc_44%,#ecfeff_100%)] px-4 py-10 text-slate-950 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-4xl rounded-[2rem] border border-white bg-white/95 p-8 text-slate-950 shadow-xl shadow-amber-100/60">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">
          Online Register
        </p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950">
          Session Attendance Trail
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
          This register starts with secure learner access. A full attendance capture table will
          follow the second semester schedule; for now, learners should lock their own profile
          before class activity is recorded.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {registerSteps.map((step, index) => (
            <div key={step} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="text-xs font-black uppercase tracking-[0.18em] text-amber-700">
                Step {index + 1}
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-700">{step}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/students"
            className="rounded-xl bg-slate-950 px-5 py-3 text-center text-sm font-black uppercase tracking-[0.16em] text-white hover:bg-slate-800"
          >
            Open Student Access
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-black uppercase tracking-[0.16em] text-slate-800 hover:bg-white"
          >
            Back To Landing
          </Link>
        </div>
      </section>
    </main>
  );
}
