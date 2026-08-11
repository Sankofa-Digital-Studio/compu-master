import { nated5ReadyGates } from "@/lib/nated5GateLibrary";

export type TopicTaskEntry = {
  code: string;
  label: string;
  topic: "topic1" | "topic2" | "topic4" | "topic5";
  section: string;
  type: "section_pack" | "mastery" | "guide" | "worked_example" | "challenge_test";
};

function normalizeNatedTopic(topic: string): TopicTaskEntry["topic"] {
  if (topic === "Topic 2") return "topic2";
  if (topic === "Topic 4") return "topic4";
  if (topic === "Topic 5") return "topic5";
  return "topic1";
}

function buildNated5TopicTaskEntries(): TopicTaskEntry[] {
  return nated5ReadyGates.map((gate) => ({
    code: gate.id,
    label: `${gate.topic} - ${gate.section} Source-Led Gate`,
    topic: normalizeNatedTopic(gate.topic),
    section: gate.section.replace(/^Section\s+/i, ""),
    type: gate.id.endsWith("mastery") ? "mastery" : "challenge_test",
  }));
}

const baseTopicTaskCatalogN5: TopicTaskEntry[] = [
  { code: "topic1_s1", label: "Topic 1 - Section 1", topic: "topic1", section: "1", type: "section_pack" },
  { code: "topic1_s2", label: "Topic 1 - Section 2", topic: "topic1", section: "2", type: "section_pack" },
  { code: "topic1_s3", label: "Topic 1 - Section 3", topic: "topic1", section: "3", type: "section_pack" },
  { code: "topic1_s4a", label: "Topic 1 - Section 4A", topic: "topic1", section: "4A", type: "section_pack" },
  { code: "topic1_s4b", label: "Topic 1 - Section 4B", topic: "topic1", section: "4B", type: "section_pack" },
  { code: "topic1_s4c", label: "Topic 1 - Section 4C", topic: "topic1", section: "4C", type: "section_pack" },
  { code: "topic1_s6a", label: "Topic 1 - Section 6A", topic: "topic1", section: "6A", type: "section_pack" },
  { code: "topic1_s6b", label: "Topic 1 - Section 6B", topic: "topic1", section: "6B", type: "section_pack" },
  { code: "topic1_s6c", label: "Topic 1 - Section 6C", topic: "topic1", section: "6C", type: "section_pack" },
  { code: "topic1_s7a", label: "Topic 1 - Section 7A", topic: "topic1", section: "7A", type: "section_pack" },
  { code: "topic1_s7b", label: "Topic 1 - Section 7B", topic: "topic1", section: "7B", type: "section_pack" },
  { code: "topic1_mastery", label: "Topic 1 - Mastery Assessment", topic: "topic1", section: "Mastery", type: "mastery" },
  { code: "topic2_s1a_guide", label: "Topic 2 - Section 1A Guide", topic: "topic2", section: "1A", type: "guide" },
  { code: "topic2_s1a_worked", label: "Topic 2 - Section 1A Worked Example", topic: "topic2", section: "1A", type: "worked_example" },
  { code: "topic2_s1a_challenge", label: "Topic 2 - Section 1A Challenge Test", topic: "topic2", section: "1A", type: "challenge_test" },
  { code: "topic2_s1b_guide", label: "Topic 2 - Section 1B Guide", topic: "topic2", section: "1B", type: "guide" },
  { code: "topic2_s1b_worked", label: "Topic 2 - Section 1B Worked Example", topic: "topic2", section: "1B", type: "worked_example" },
  { code: "topic2_s1b_challenge", label: "Topic 2 - Section 1B Challenge Test", topic: "topic2", section: "1B", type: "challenge_test" },
  { code: "topic2_s2a_guide", label: "Topic 2 - Section 2A Guide", topic: "topic2", section: "2A", type: "guide" },
  { code: "topic2_s2a_worked", label: "Topic 2 - Section 2A Worked Example", topic: "topic2", section: "2A", type: "worked_example" },
  { code: "topic2_s2a_challenge", label: "Topic 2 - Section 2A Challenge Test", topic: "topic2", section: "2A", type: "challenge_test" },
  { code: "topic2_s2b_guide", label: "Topic 2 - Section 2B Guide", topic: "topic2", section: "2B", type: "guide" },
  { code: "topic2_s2b_worked", label: "Topic 2 - Section 2B Worked Example", topic: "topic2", section: "2B", type: "worked_example" },
  { code: "topic2_s2b_challenge", label: "Topic 2 - Section 2B Challenge Test", topic: "topic2", section: "2B", type: "challenge_test" },
  { code: "topic2_s2b_extra_practice", label: "Topic 2 - Section 2B Extra Practice", topic: "topic2", section: "2B", type: "worked_example" },
  { code: "topic2_s3_revision_map", label: "Topic 2 - Section 3 Consolidation Revision Map", topic: "topic2", section: "3", type: "section_pack" },
  { code: "topic2_mastery_150", label: "Topic 2 - Mastery Assessment 150 Marks", topic: "topic2", section: "Mastery", type: "mastery" },
  { code: "topic4_s1a_guide", label: "Topic 4 - Section 1A Guide", topic: "topic4", section: "1A", type: "guide" },
  { code: "topic4_s1a_worked", label: "Topic 4 - Section 1A Worked Example", topic: "topic4", section: "1A", type: "worked_example" },
  { code: "topic4_s1a_challenge", label: "Topic 4 - Section 1A Challenge Test", topic: "topic4", section: "1A", type: "challenge_test" },
  { code: "topic4_s1b_guide", label: "Topic 4 - Section 1B Guide", topic: "topic4", section: "1B", type: "guide" },
  { code: "topic4_s1b_worked", label: "Topic 4 - Section 1B Worked Example", topic: "topic4", section: "1B", type: "worked_example" },
  { code: "topic4_s1b_challenge", label: "Topic 4 - Section 1B Challenge Test", topic: "topic4", section: "1B", type: "challenge_test" },
  { code: "topic4_s1c_guide", label: "Topic 4 - Section 1C Guide", topic: "topic4", section: "1C", type: "guide" },
  { code: "topic4_s1c_worked", label: "Topic 4 - Section 1C Worked Example", topic: "topic4", section: "1C", type: "worked_example" },
  { code: "topic4_s1c_challenge", label: "Topic 4 - Section 1C Challenge Test", topic: "topic4", section: "1C", type: "challenge_test" },
  { code: "topic4_s2a_guide", label: "Topic 4 - Section 2A Guide", topic: "topic4", section: "2A", type: "guide" },
  { code: "topic4_s2a_worked", label: "Topic 4 - Section 2A Worked Example", topic: "topic4", section: "2A", type: "worked_example" },
  { code: "topic4_s2a_challenge", label: "Topic 4 - Section 2A Challenge Test", topic: "topic4", section: "2A", type: "challenge_test" },
  { code: "topic4_s2b_guide", label: "Topic 4 - Section 2B Guide", topic: "topic4", section: "2B", type: "guide" },
  { code: "topic4_s2b_worked", label: "Topic 4 - Section 2B Worked Example", topic: "topic4", section: "2B", type: "worked_example" },
  { code: "topic4_s2b_challenge", label: "Topic 4 - Section 2B Challenge Test", topic: "topic4", section: "2B", type: "challenge_test" },
  { code: "topic4_s2c_guide", label: "Topic 4 - Section 2C Guide", topic: "topic4", section: "2C", type: "guide" },
  { code: "topic4_s2c_worked", label: "Topic 4 - Section 2C Worked Example", topic: "topic4", section: "2C", type: "worked_example" },
  { code: "topic4_s2c_challenge", label: "Topic 4 - Section 2C Challenge Test", topic: "topic4", section: "2C", type: "challenge_test" },
  { code: "topic4_s3a_guide", label: "Topic 4 - Section 3A Guide", topic: "topic4", section: "3A", type: "guide" },
  { code: "topic4_s3a_worked", label: "Topic 4 - Section 3A Worked Example", topic: "topic4", section: "3A", type: "worked_example" },
  { code: "topic4_s3a_challenge", label: "Topic 4 - Section 3A Challenge Test", topic: "topic4", section: "3A", type: "challenge_test" },
  { code: "topic4_s3b_guide", label: "Topic 4 - Section 3B Search Evaluation Guide", topic: "topic4", section: "3B", type: "guide" },
  { code: "topic4_s3b_worked", label: "Topic 4 - Section 3B Worked Example", topic: "topic4", section: "3B", type: "worked_example" },
  { code: "topic4_s3b_challenge", label: "Topic 4 - Section 3B Challenge Test", topic: "topic4", section: "3B", type: "challenge_test" },
  { code: "topic4_s4_consolidation", label: "Topic 4 - Section 4 Consolidation", topic: "topic4", section: "4", type: "section_pack" },
  { code: "topic4_mastery_150", label: "Topic 4 - Mastery Assessment 150 Marks", topic: "topic4", section: "Mastery", type: "mastery" },
];

export const topicTaskCatalogN5: TopicTaskEntry[] = [
  ...baseTopicTaskCatalogN5,
  ...buildNated5TopicTaskEntries(),
];
