import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import { resolveContentAssetAbsolutePath } from "@/lib/contentAssetServer";
import { getContentAsset } from "@/lib/contentRegistry";

type RouteContext = {
  params: Promise<{ assetId: string }>;
};

const mimeTypes = {
  html: "text/html; charset=utf-8",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  md: "text/markdown; charset=utf-8",
} as const;

export async function GET(_: Request, context: RouteContext) {
  const { assetId } = await context.params;
  const asset = getContentAsset(assetId);

  if (!asset) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  const file = await readFile(resolveContentAssetAbsolutePath(asset));

  return new NextResponse(file, {
    headers: {
      "Content-Type": mimeTypes[asset.format],
      "Content-Disposition": `inline; filename="${asset.relativePath.split(/[\\/]/).pop()}"`,
      "Cache-Control": "no-store",
    },
  });
}
