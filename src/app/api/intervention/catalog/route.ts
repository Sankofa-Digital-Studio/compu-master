import { NextRequest, NextResponse } from "next/server";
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
    return NextResponse.json({ subject });
  }

  return NextResponse.json({ subjects: getSubjectCatalog() });
}
