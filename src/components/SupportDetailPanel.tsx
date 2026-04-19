"use client";

type SupportDetailPanelProps = {
  title: string;
  description: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
};

export default function SupportDetailPanel({
  title,
  description,
  children,
  defaultOpen = false,
}: SupportDetailPanelProps) {
  return (
    <details
      className="rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50/80 px-5 py-5 dark:border-zinc-700 dark:bg-zinc-950/40"
      open={defaultOpen}
    >
      <summary className="cursor-pointer list-none">
        <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">
          Support Layer
        </div>
        <div className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
          {title}
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {description}
        </p>
      </summary>
      <div className="mt-5 space-y-6">{children}</div>
    </details>
  );
}
