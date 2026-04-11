import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-slate-50 dark:bg-zinc-950 px-4 sm:px-6 lg:px-8 py-20">
      <main className="max-w-5xl mx-auto text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-600 mb-4">
          Locked Intervention Mode
        </p>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-8">
          Computer Practice N5 Pressure System
        </h1>
        <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 mb-10 max-w-3xl mx-auto leading-relaxed">
          This system is built to force exam discipline before the internal assessment. One gate at a time. Fixed timer. No self-selection. Accuracy, speed, manipulation quality, and instruction control are all tracked.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
          <Link
            href="/exam"
            className="w-full sm:w-auto px-8 py-4 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shadow-lg hover:shadow-xl transition-all text-lg"
          >
            Open Active Gate
          </Link>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-8 py-4 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-900 dark:text-white font-bold rounded-lg shadow-sm transition-all text-lg"
          >
            View Dashboard
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mt-12 text-left">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-zinc-800">
            <h3 className="text-xl font-semibold mb-3 text-slate-900 dark:text-white">Single-Gate Release</h3>
            <p className="text-slate-600 dark:text-slate-400">
              Students do not pick the next task. Only one released test is available until it is completed and locked.
            </p>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-zinc-800">
            <h3 className="text-xl font-semibold mb-3 text-slate-900 dark:text-white">Non-Restart Timer</h3>
            <p className="text-slate-600 dark:text-slate-400">
              Once a gate starts, the timer keeps running. Refreshing or leaving does not reset the attempt.
            </p>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-zinc-800">
            <h3 className="text-xl font-semibold mb-3 text-slate-900 dark:text-white">Leak Exposure</h3>
            <p className="text-slate-600 dark:text-slate-400">
              Results are stored against rubric leaks so remediation can target the exact reason marks are being lost.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
