import { NextRequest, NextResponse } from "next/server";
import { getAllContentAssets, getSubjectAssets } from "@/lib/contentRegistry";
import {
  getSubjectCatalog,
  getSubjectDefinition,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import { getTopic1Modules } from "@/lib/topic1Modules";
import { getFeatureFlags } from "@/lib/featureFlags";
import { listTopicSectionStates } from "@/lib/interventionStore";

export async function GET(request: NextRequest) {
  const flags = getFeatureFlags();
  const requestedSubject = request.nextUrl.searchParams.get("subjectCode");
  const topicSectionStates = (await listTopicSectionStates()).filter(
    (state) => state.contentState === "released"
  );

  if (requestedSubject) {
    const subjectCode = resolveSubjectCode(requestedSubject, null);
    const subject = getSubjectDefinition(subjectCode);
    const assets = getSubjectAssets(subjectCode);
    return NextResponse.json({
      subject,
      assets,
      topic1Modules:
        flags.topic1BundleEnabled && subjectCode === "n5" ? getTopic1Modules("wave1") : [],
      topicSectionStates,
    });
  }

  return NextResponse.json({
    subjects: getSubjectCatalog(),
    assets: getAllContentAssets(),
    topic1Modules: flags.topic1BundleEnabled ? getTopic1Modules("wave1") : [],
    topicSectionStates,
  });
}
