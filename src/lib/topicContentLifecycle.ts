import type { ScriptUploadState } from "@/lib/interventionStore";

export type TopicContentState = "draft" | "ready_for_review" | "released";
export type TopicArtifactType = "guide" | "worked_example" | "challenge_test" | "unknown";

export type TopicSectionLifecycle = {
  topicCode: string;
  sectionCode: string;
  contentState: TopicContentState;
  requiredArtifacts: TopicArtifactType[];
  missingArtifacts: TopicArtifactType[];
  presentArtifacts: TopicArtifactType[];
  updatedAt: number;
  updatedBy: string;
};

export const TOPIC4_CODE = "topic4";
export const TOPIC2_CODE = "topic2";
export const TOPIC1_CODE = "topic1";
export const TOPIC4_REQUIRED_ARTIFACTS: TopicArtifactType[] = [
  "guide",
  "worked_example",
  "challenge_test",
];
export const TOPIC_REQUIRED_ARTIFACTS = TOPIC4_REQUIRED_ARTIFACTS;

const topic4SectionAssessmentPrefix: Record<string, string> = {
  topic4_s1a: "1A",
  topic4_s1b: "1B",
  topic4_s1c: "1C",
  topic4_s2a: "2A",
  topic4_s2b: "2B",
  topic4_s2c: "2C",
  topic4_s3a: "3A",
  topic4_s3b: "3B",
  topic4_s4: "4",
  topic4_mastery: "Mastery",
};

const topic2SectionAssessmentPrefix: Record<string, string> = {
  topic2_s1a: "1A",
  topic2_s1b: "1B",
  topic2_s2a: "2A",
  topic2_s2b: "2B",
  topic2_s3: "3",
  topic2_mastery: "Mastery",
};

const topic1SectionAssessmentPrefix: Record<string, string> = {
  topic1_s1: "1",
  topic1_s2: "2",
  topic1_s3: "3",
  topic1_s4a: "4A",
  topic1_s4b: "4B",
  topic1_s4c: "4C",
  topic1_s6a: "6A",
  topic1_s6b: "6B",
  topic1_s6c: "6C",
  topic1_s7a: "7A",
  topic1_s7b: "7B",
  topic1_section1: "1",
  topic1_section2: "2",
  topic1_section3: "3",
  topic1_section4: "4",
  topic1_section5: "5",
  topic1_section6: "6",
  topic1_section7: "7",
  topic1_section8: "8",
  topic1_mastery: "Mastery",
};

function normalizeAssessmentCode(assessmentCode: string) {
  return assessmentCode.trim().toLowerCase().replaceAll("-", "_");
}

export function inferTopic4SectionCode(assessmentCode: string) {
  const normalized = normalizeAssessmentCode(assessmentCode);
  for (const [prefix, sectionCode] of Object.entries(topic4SectionAssessmentPrefix)) {
    if (normalized.startsWith(prefix)) {
      return sectionCode;
    }
  }
  return null;
}

export function inferTopic2SectionCode(assessmentCode: string) {
  const normalized = normalizeAssessmentCode(assessmentCode);
  for (const [prefix, sectionCode] of Object.entries(topic2SectionAssessmentPrefix)) {
    if (normalized.startsWith(prefix)) {
      return sectionCode;
    }
  }
  return null;
}

export function inferTopic1SectionCode(assessmentCode: string) {
  const normalized = normalizeAssessmentCode(assessmentCode);
  for (const [prefix, sectionCode] of Object.entries(topic1SectionAssessmentPrefix)) {
    if (normalized.startsWith(prefix)) {
      return sectionCode;
    }
  }
  return null;
}

export function inferTopicArtifactTypeFromFileName(fileName: string): TopicArtifactType {
  const normalized = fileName.trim().toLowerCase();
  if (!normalized) {
    return "unknown";
  }
  if (
    normalized.includes("challenge_test") ||
    normalized.includes("challenge test") ||
    normalized.includes("_challenge") ||
    normalized.includes("-challenge")
  ) {
    return "challenge_test";
  }
  if (
    normalized.includes("worked_examples") ||
    normalized.includes("worked example") ||
    normalized.includes("_worked") ||
    normalized.includes("-worked")
  ) {
    return "worked_example";
  }
  if (
    normalized.includes("cbt_guide") ||
    normalized.includes("cbt guide") ||
    normalized.includes("_guide") ||
    normalized.includes("-guide")
  ) {
    return "guide";
  }
  return "unknown";
}

export function inferTopicArtifactTypeFromAssessmentCode(assessmentCode: string) {
  return inferTopicArtifactTypeFromFileName(assessmentCode);
}

export function collectTopicSectionArtifacts(
  uploads: ScriptUploadState[],
  topicCode: string,
  sectionCode: string
) {
  const artifacts = new Set<TopicArtifactType>();
  for (const upload of uploads) {
    if (upload.topicCode?.toLowerCase() !== topicCode.toLowerCase()) {
      continue;
    }
    if (upload.sectionCode?.toUpperCase() !== sectionCode.toUpperCase()) {
      continue;
    }
    if (upload.artifactType) {
      artifacts.add(upload.artifactType);
      continue;
    }
    artifacts.add(inferTopicArtifactTypeFromFileName(upload.originalFileName));
  }
  return artifacts;
}

export function buildTopicSectionSnapshot(input: {
  topicCode: string;
  sectionCode: string;
  contentState: TopicContentState;
  uploads: ScriptUploadState[];
  updatedAt: number;
  updatedBy: string;
}) {
  const requiredArtifacts = TOPIC_REQUIRED_ARTIFACTS;
  const presentArtifacts = Array.from(
    collectTopicSectionArtifacts(input.uploads, input.topicCode, input.sectionCode)
  ).filter(
    (artifact): artifact is Exclude<TopicArtifactType, "unknown"> => artifact !== "unknown"
  );
  const presentArtifactSet = new Set<TopicArtifactType>(presentArtifacts);
  const missingArtifacts = requiredArtifacts.filter(
    (required) => !presentArtifactSet.has(required)
  );

  return {
    topicCode: input.topicCode,
    sectionCode: input.sectionCode,
    contentState: input.contentState,
    requiredArtifacts,
    missingArtifacts,
    presentArtifacts,
    updatedAt: input.updatedAt,
    updatedBy: input.updatedBy,
  } satisfies TopicSectionLifecycle;
}
