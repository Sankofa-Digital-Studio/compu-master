"use client";

type ProgressState = "pending" | "active" | "completed";

type ProgressItem = {
  label: string;
  state: ProgressState;
};

type LearnerProgressRibbonProps = {
  items: ProgressItem[];
};

export default function LearnerProgressRibbon({
  items,
}: LearnerProgressRibbonProps) {
  return (
    <div className="mb-6 rounded-[1.5rem] border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
        Learner Progress
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {items.map((item, index) => (
          <div
            key={item.label}
            className={`rounded-xl px-3 py-3 text-sm ${
              item.state === "completed"
                ? "bg-green-50 text-green-900 ring-1 ring-green-200 dark:bg-green-950/20 dark:text-green-100 dark:ring-green-900/40"
                : item.state === "active"
                  ? "bg-amber-50 text-amber-950 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-100 dark:ring-amber-900/40"
                  : "bg-slate-50 text-slate-500 ring-1 ring-slate-200 dark:bg-zinc-950 dark:text-slate-400 dark:ring-zinc-800"
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-[0.16em]">
              Step {index + 1}
            </div>
            <div className="mt-1 font-semibold">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
