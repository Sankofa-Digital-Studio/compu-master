import { NextResponse } from "next/server";
import {
  getStorageMode,
  listAttempts,
  listReleases,
  listStudentProfiles,
} from "@/lib/interventionStore";
import { getSubjectCatalog } from "@/lib/interventionCatalog";

export async function GET() {
  const [attempts, releases, profiles] = await Promise.all([
    listAttempts(),
    listReleases(),
    listStudentProfiles(),
  ]);
  const storageMode = await getStorageMode();
  return NextResponse.json({
    attempts,
    releases,
    profiles,
    subjects: getSubjectCatalog(),
    storageMode,
  });
}
