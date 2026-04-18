"use client";

import Link from "next/link";
import {
  buildContentAssetHref,
  getExtractedEvidenceItems,
} from "@/lib/contentRegistry";

type EvidenceCollectionProps = {
  title: string;
  description?: string;
  evidenceIds: string[];
  emptyMessage?: string;
};

export default function EvidenceCollection({
  title,
  description,
  evidenceIds,
  emptyMessage,
}: EvidenceCollectionProps) {
  const evidenceItems = getExtractedEvidenceItems(evidenceIds);

  if (!evidenceItems.length) {
    return emptyMessage ? (
      <div className="rounded-xl border border-dashed border-slate-300 px-4 py-4 text-sm text-slate-500 dark:border-zinc-700 dark:text-slate-400">
        {emptyMessage}
      </div>
    ) : null;
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h3>
      {description ? (
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{description}</p>
      ) : null}
      <div className="mt-5 space-y-4">
        {evidenceItems.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.18em]">
              <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-800 dark:bg-blue-950/30 dark:text-blue-300">
                {item.category.replaceAll("_", " ")}
              </span>
            </div>
            <div className="mt-3 font-semibold text-slate-900 dark:text-white">
              {item.title}
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {item.summary}
            </p>
            <Link
              href={buildContentAssetHref(item.assetId)}
              target="_blank"
              className="mt-4 inline-flex rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
            >
              Open Supporting Source
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
