import { NextResponse } from "next/server";
import { listAttempts, listReleases } from "@/lib/interventionStore";

export async function GET() {
  const [attempts, releases] = await Promise.all([listAttempts(), listReleases()]);
  return NextResponse.json({ attempts, releases });
}
