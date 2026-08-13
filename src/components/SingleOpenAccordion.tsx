"use client";

import type { ReactNode } from "react";

type SingleOpenAccordionItem = {
  id: string;
  label: ReactNode;
  content: ReactNode;
};

type SingleOpenAccordionProps = {
  items: SingleOpenAccordionItem[];
  openItemId: string | null;
  onOpenItemChange: (itemId: string | null) => void;
  className?: string;
};

export default function SingleOpenAccordion({
  items,
  openItemId,
  onOpenItemChange,
  className = "space-y-3",
}: SingleOpenAccordionProps) {
  return (
    <div className={className}>
      {items.map((item) => {
        const isOpen = openItemId === item.id;
        const panelId = `accordion-panel-${item.id}`;

        return (
          <section
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => onOpenItemChange(isOpen ? null : item.id)}
              className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-black uppercase tracking-[0.16em] text-slate-700 transition-colors hover:bg-amber-50/60 dark:text-slate-200 dark:hover:bg-amber-950/20"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition-all duration-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200 ${
                  isOpen ? "rotate-180 border-amber-400 text-amber-600 dark:text-amber-300" : ""
                }`}
              >
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" focusable="false">
                  <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
            {isOpen ? (
              <div id={panelId} className="animate-in fade-in slide-in-from-top-1 space-y-3 px-3 pb-3 duration-200">
                {item.content}
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
