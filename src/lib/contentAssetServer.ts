import path from "path";
import type { ContentAsset } from "@/lib/contentRegistry";

export function resolveContentAssetAbsolutePath(asset: ContentAsset) {
  return path.join(process.cwd(), asset.relativePath);
}
