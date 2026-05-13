import { NextRequest, NextResponse } from "next/server";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { saveInterventionEvent } from "@/lib/interventionStore";

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as {
    subjectCode?: string;
    metadata?: Record<string, unknown>;
  };
  const subjectCode = resolveSubjectCode(payload.subjectCode, null);
  const saved = await saveInterventionEvent({
    eventName: "missing_profile_reported",
    actor: "system",
    studentCode: `MISSING_PROFILE_${subjectCode.toUpperCase()}`,
    subjectCode,
    metadata: {
      source: "student_access",
      ...(payload.metadata ?? {}),
    },
  });

  return NextResponse.json({ event: saved });
}
