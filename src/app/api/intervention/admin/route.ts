import { NextResponse } from "next/server";
import {
  getStorageMode,
  listAttempts,
  listReleases,
  listStudentIdentities,
  listStudentProfiles,
} from "@/lib/interventionStore";
import { getSubjectCatalog } from "@/lib/interventionCatalog";

export async function GET() {
  const [attempts, releases, profiles, identities] = await Promise.all([
    listAttempts(),
    listReleases(),
    listStudentProfiles(),
    listStudentIdentities(),
  ]);
  const storageMode = await getStorageMode();
  return NextResponse.json({
    attempts,
    releases,
    profiles,
    identities,
    subjects: getSubjectCatalog(),
    storageMode,
  });
}
