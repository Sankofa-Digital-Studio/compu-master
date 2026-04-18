"use client";

import Link from "next/link";
import {
  buildContentAssetHref,
  getContentAssets,
} from "@/lib/contentRegistry";

type AssetCollectionProps = {
  title: string;
  description?: string;
  assetIds: string[];
  emptyMessage?: string;
};

export default function AssetCollection({
  title,
  description,
  assetIds,
  emptyMessage,
}: AssetCollectionProps) {
  const assets = getContentAssets(assetIds);

  if (!assets.length) {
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
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.18em]">
              <span className="rounded-full bg-slate-200 px-2 py-1 text-slate-700 dark:bg-zinc-800 dark:text-slate-300">
                {asset.kind.replaceAll("_", " ")}
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-1 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                {asset.format}
              </span>
            </div>
            <div className="mt-3 font-semibold text-slate-900 dark:text-white">
              {asset.title}
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {asset.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {asset.competencies.slice(0, 3).map((competency) => (
                <span
                  key={competency}
                  className="rounded-full bg-white px-2 py-1 text-[11px] text-slate-600 dark:bg-zinc-900 dark:text-slate-300"
                >
                  {competency.replaceAll("_", " ")}
                </span>
              ))}
            </div>
            <Link
              href={buildContentAssetHref(asset.id)}
              target="_blank"
              className="mt-4 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Open Resource
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
