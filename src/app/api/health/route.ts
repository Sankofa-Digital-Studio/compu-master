import { NextResponse } from "next/server";
import { getStorageMode } from "@/lib/interventionStore";

export async function GET() {
  const storageMode = await getStorageMode();
  return NextResponse.json({
    ok: true,
    service: "computer-master-class",
    storageMode,
    timestamp: Date.now(),
  });
}

