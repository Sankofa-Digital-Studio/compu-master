"use client";

import Link from "next/link";

type PriorityLink = {
  label: string;
  href?: string;
  onClick?: () => void;
  tone?: "primary" | "secondary";
};

type JumpLink = {
  label: string;
  href?: string;
  onClick?: () => void;
};

type MobilePriorityPanelProps = {
  eyebrow: string;
  title: string;
  summary: string;
  chips?: string[];
  primaryLink?: PriorityLink;
  secondaryLink?: PriorityLink;
  jumpLinks?: JumpLink[];
};

export default function MobilePriorityPanel({
  eyebrow,
  title,
  summary,
  chips = [],
  primaryLink,
  secondaryLink,
  jumpLinks = [],
}: MobilePriorityPanelProps) {
  return (
    <section className="mb-6 lg:hidden">
      <div className="sticky top-3 z-20 rounded-[1.5rem] border border-amber-200 bg-white/95 p-4 shadow-xl shadow-amber-100/60 backdrop-blur dark:border-amber-900/40 dark:bg-zinc-950/95">
        <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-600">
          {eyebrow}
        </div>
        <h2 className="mt-2 text-xl font-black tracking-tight text-slate-950 dark:text-white">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {summary}
        </p>

        {chips.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <span
                key={chip}
                className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
              >
                {chip}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-4 grid grid-cols-1 gap-2">
          {primaryLink ? (
            primaryLink.onClick ? (
              <button
                type="button"
                onClick={primaryLink.onClick}
                className="rounded-xl bg-slate-950 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800"
              >
                {primaryLink.label}
              </button>
            ) : (
              <Link
                href={primaryLink.href ?? "#"}
                className="rounded-xl bg-slate-950 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800"
              >
                {primaryLink.label}
              </Link>
            )
          ) : null}
          {secondaryLink ? (
            secondaryLink.onClick ? (
              <button
                type="button"
                onClick={secondaryLink.onClick}
                className={`rounded-xl px-4 py-3 text-center text-sm font-bold transition ${
                  secondaryLink.tone === "primary"
                    ? "bg-amber-600 text-white hover:bg-amber-700"
                    : "border border-slate-300 text-slate-800 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
                }`}
              >
                {secondaryLink.label}
              </button>
            ) : (
              <Link
                href={secondaryLink.href ?? "#"}
                className={`rounded-xl px-4 py-3 text-center text-sm font-bold transition ${
                  secondaryLink.tone === "primary"
                    ? "bg-amber-600 text-white hover:bg-amber-700"
                    : "border border-slate-300 text-slate-800 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
                }`}
              >
                {secondaryLink.label}
              </Link>
            )
          ) : null}
        </div>

        {jumpLinks.length > 0 ? (
          <div className="mt-4">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Jump To
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {jumpLinks.map((link) => (
                link.onClick ? (
                  <button
                    type="button"
                    key={link.label}
                    onClick={link.onClick}
                    className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
                  >
                    {link.label}
                  </button>
                ) : (
                  <a
                    key={link.href ?? link.label}
                    href={link.href}
                    className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
                  >
                    {link.label}
                  </a>
                )
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
