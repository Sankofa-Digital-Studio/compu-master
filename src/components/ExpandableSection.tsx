"use client";
import { useState } from "react";

type ExpandableSectionProps = {
  title: string;
  description?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
};

export default function ExpandableSection({
  title,
  description,
  children,
  defaultOpen = false,
}: ExpandableSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details
      className="group rounded-[1.5rem] border border-slate-200 bg-white px-5 py-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      open={defaultOpen}
      onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="cursor-pointer list-none">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-lg font-bold text-slate-900 dark:text-white">
              {title}
            </div>
            {description ? (
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-600 group-open:hidden dark:bg-zinc-950 dark:text-slate-300">
              Show more
            </span>
            <span className="hidden rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white group-open:inline-flex dark:bg-white dark:text-slate-900">
              Show less
            </span>
          </div>
        </div>
      </summary>
      <div className="mt-5">{open ? children : null}</div>
    </details>
  );
}
