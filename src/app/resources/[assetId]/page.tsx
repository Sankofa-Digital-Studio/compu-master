import { readFile } from "fs/promises";
import { notFound, redirect } from "next/navigation";
import { resolveContentAssetAbsolutePath } from "@/lib/contentAssetServer";
import { getContentAsset } from "@/lib/contentRegistry";

type ResourcePageProps = {
  params: Promise<{ assetId: string }>;
};

export default async function ResourcePage({ params }: ResourcePageProps) {
  const { assetId } = await params;
  const asset = getContentAsset(assetId);

  if (!asset) {
    notFound();
  }

  if (asset.format !== "html") {
    redirect(`/api/intervention/assets/${asset.id}`);
  }

  const html = await readFile(resolveContentAssetAbsolutePath(asset), "utf8");

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 rounded-3xl border border-slate-800 bg-slate-900 p-6">
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-amber-300">
            App Resource Viewer
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-tight">{asset.title}</h1>
          <p className="mt-3 max-w-3xl text-sm text-slate-300">{asset.description}</p>
        </div>
        <iframe
          title={asset.title}
          srcDoc={html}
          className="min-h-[80vh] w-full rounded-3xl border border-slate-800 bg-white"
          sandbox="allow-scripts allow-same-origin allow-forms"
        />
      </div>
    </div>
  );
}
