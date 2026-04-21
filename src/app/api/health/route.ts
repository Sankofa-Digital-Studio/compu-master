import { NextRequest } from "next/server";
import { getStorageMode } from "@/lib/interventionStore";
import { getApiMeta, jsonOk } from "@/lib/apiRuntime";

export async function GET(request: NextRequest) {
  const meta = getApiMeta(request);
  const storageMode = await getStorageMode();
  return jsonOk(
    {
      ok: true,
      service: "computer-master-class",
      appEnv: process.env.APP_ENV ?? process.env.NODE_ENV ?? "unknown",
      storageMode,
      timestamp: Date.now(),
      requestId: meta.requestId,
    },
    request,
    meta
  );
}

