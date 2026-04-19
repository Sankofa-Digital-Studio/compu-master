"use client";

import Link from "next/link";

type ActionLink = {
  label: string;
  href: string;
  tone?: "primary" | "secondary";
};

type StudentActionRailProps = {
  title: string;
  studentName: string;
  allocatedNumber?: string;
  summary: string;
  statusLabel: string;
  statusValue: string;
  focusTitle: string;
  focusItems: string[];
  primaryAction: ActionLink;
  secondaryAction?: ActionLink;
};

export default function StudentActionRail({
  title,
  studentName,
  allocatedNumber,
  summary,
  statusLabel,
  statusValue,
  focusTitle,
  focusItems,
  primaryAction,
  secondaryAction,
}: StudentActionRailProps) {
  return (
    <section className="mb-8 rounded-[2rem] border border-amber-200 bg-[linear-gradient(145deg,#fffdf7_0%,#fff7ed_50%,#ffffff_100%)] p-6 shadow-xl shadow-amber-100/50 dark:border-amber-900/40 dark:bg-[linear-gradient(145deg,rgba(24,24,27,0.98)_0%,rgba(39,39,42,0.94)_100%)]">
      <div className="grid gap-6 lg:grid-cols-[1.4fr,0.9fr]">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-600">
            Student Action Rail
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
            {title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">{studentName}</span>
            {allocatedNumber ? (
              <span className="rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-slate-700 ring-1 ring-slate-200 dark:bg-zinc-950 dark:text-slate-200 dark:ring-zinc-700">
                {allocatedNumber}
              </span>
            ) : null}
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300">
            {summary}
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link
              href={primaryAction.href}
              className="rounded-2xl bg-slate-950 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800"
            >
              {primaryAction.label}
            </Link>
            {secondaryAction ? (
              <Link
                href={secondaryAction.href}
                className={`rounded-2xl px-5 py-3 text-center text-sm font-bold transition ${
                  secondaryAction.tone === "primary"
                    ? "bg-amber-600 text-white hover:bg-amber-700"
                    : "border border-slate-300 text-slate-900 hover:bg-slate-50 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-800"
                }`}
              >
                {secondaryAction.label}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div className="rounded-[1.5rem] bg-slate-950 p-5 text-white shadow-lg shadow-slate-200/50 dark:bg-zinc-950">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
              {statusLabel}
            </div>
            <div className="mt-2 text-3xl font-black">{statusValue}</div>
          </div>

          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
              {focusTitle}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {focusItems.length > 0 ? (
                focusItems.map((item) => (
                  <span
                    key={item}
                    className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
                  >
                    {item}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  No urgent focus items yet.
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
