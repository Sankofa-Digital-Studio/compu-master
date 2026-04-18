import { NextRequest, NextResponse } from "next/server";
import { getAllContentAssets, getSubjectAssets } from "@/lib/contentRegistry";
import {
  getSubjectCatalog,
  getSubjectDefinition,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";

export async function GET(request: NextRequest) {
  const requestedSubject = request.nextUrl.searchParams.get("subjectCode");

  if (requestedSubject) {
    const subjectCode = resolveSubjectCode(requestedSubject, null);
    const subject = getSubjectDefinition(subjectCode);
    const assets = getSubjectAssets(subjectCode);
    return NextResponse.json({ subject, assets });
  }

  return NextResponse.json({
    subjects: getSubjectCatalog(),
    assets: getAllContentAssets(),
  });
}
