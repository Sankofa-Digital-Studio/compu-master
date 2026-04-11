import { NextResponse } from "next/server";
import { getStorageMode, listAttempts, listReleases } from "@/lib/interventionStore";
import { getSubjectCatalog } from "@/lib/interventionCatalog";

export async function GET() {
  const [attempts, releases] = await Promise.all([listAttempts(), listReleases()]);
  const storageMode = await getStorageMode();
  return NextResponse.json({
    attempts,
    releases,
    subjects: getSubjectCatalog(),
    storageMode,
  });
}
