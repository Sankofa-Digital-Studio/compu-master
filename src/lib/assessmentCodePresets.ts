import type { SubjectCode } from "@/lib/interventionAttempt";
import { topicTaskCatalogN5 } from "@/lib/topicTaskCatalog";
import { nated6Gates } from "@/lib/nated6GateLibrary";
import { catGates } from "@/lib/catGateLibrary";

export type AssessmentCodePreset = { value: string; label: string };

const commonTopic1Presets: AssessmentCodePreset[] = [
  { value: "topic1_s1", label: "Topic 1 - Section 1" },
  { value: "topic1_s2", label: "Topic 1 - Section 2" },
  { value: "topic1_s3", label: "Topic 1 - Section 3" },
  { value: "topic1_s4a", label: "Topic 1 - Section 4A" },
  { value: "topic1_s4b", label: "Topic 1 - Section 4B" },
  { value: "topic1_s4c", label: "Topic 1 - Section 4C" },
  { value: "topic1_s6a", label: "Topic 1 - Section 6A" },
  { value: "topic1_s6b", label: "Topic 1 - Section 6B" },
  { value: "topic1_s6c", label: "Topic 1 - Section 6C" },
  { value: "topic1_s7a", label: "Topic 1 - Section 7A" },
  { value: "topic1_s7b", label: "Topic 1 - Section 7B" },
  { value: "topic1_mastery", label: "Topic 1 - Mastery Assessment" },
];

const topic4Presets: AssessmentCodePreset[] = [
  { value: "topic4_s1a_guide", label: "Topic 4 - Section 1A Guide" },
  { value: "topic4_s1a_worked", label: "Topic 4 - Section 1A Worked Example" },
  { value: "topic4_s1a_challenge", label: "Topic 4 - Section 1A Challenge Test" },
  { value: "topic4_s1b_guide", label: "Topic 4 - Section 1B Guide" },
  { value: "topic4_s1b_worked", label: "Topic 4 - Section 1B Worked Example" },
  { value: "topic4_s1b_challenge", label: "Topic 4 - Section 1B Challenge Test" },
  { value: "topic4_s1c_guide", label: "Topic 4 - Section 1C Guide" },
  { value: "topic4_s1c_worked", label: "Topic 4 - Section 1C Worked Example" },
  { value: "topic4_s1c_challenge", label: "Topic 4 - Section 1C Challenge Test" },
];

const topic2Presets: AssessmentCodePreset[] = [
  { value: "topic2_s1a_guide", label: "Topic 2 - Section 1A Guide" },
  { value: "topic2_s1a_worked", label: "Topic 2 - Section 1A Worked Example" },
  { value: "topic2_s1a_challenge", label: "Topic 2 - Section 1A Challenge Test" },
  { value: "topic2_s1b_guide", label: "Topic 2 - Section 1B Guide" },
  { value: "topic2_s1b_worked", label: "Topic 2 - Section 1B Worked Example" },
  { value: "topic2_s1b_challenge", label: "Topic 2 - Section 1B Challenge Test" },
  { value: "topic2_s2a_guide", label: "Topic 2 - Section 2A Guide" },
  { value: "topic2_s2a_worked", label: "Topic 2 - Section 2A Worked Example" },
  { value: "topic2_s2a_challenge", label: "Topic 2 - Section 2A Challenge Test" },
  { value: "topic2_s2b_guide", label: "Topic 2 - Section 2B Guide" },
  { value: "topic2_s2b_worked", label: "Topic 2 - Section 2B Worked Example" },
  { value: "topic2_s2b_challenge", label: "Topic 2 - Section 2B Challenge Test" },
  { value: "topic2_s2b_extra_practice", label: "Topic 2 - Section 2B Extra Practice" },
  { value: "topic2_s3_revision_map", label: "Topic 2 - Section 3 Revision Map" },
  { value: "topic2_mastery_150", label: "Topic 2 - Mastery 150 Marks" },
];

const nated5SourceLedPresets: AssessmentCodePreset[] = topicTaskCatalogN5
  .filter((task) => task.code.includes("-"))
  .map((task) => ({
    value: task.code,
    label: task.label,
  }));

const nated6SourceLedPresets: AssessmentCodePreset[] = nated6Gates.map((gate) => ({
  value: gate.id,
  label: `${gate.moduleTitle} - ${gate.learnerTitle}`,
}));

const catSourceLedPresets: AssessmentCodePreset[] = catGates.map((gate) => ({
  value: gate.id,
  label: `${gate.gateLabel} - ${gate.learnerTitle}`,
}));

const presetsBySubject: Record<SubjectCode, AssessmentCodePreset[]> = {
  cat: [
    { value: "semester_marks", label: "Semester Marks" },
    { value: "task_1", label: "Task 1 Correction" },
    { value: "task_2", label: "Task 2 Correction" },
    { value: "task_3", label: "Task 3 Correction" },
    { value: "file_management", label: "File Management Drill" },
    { value: "onenote_mastery", label: "OneNote Mastery Drill" },
    { value: "question_bank_archive", label: "Question Bank / Archive" },
    ...catSourceLedPresets,
  ],
  n5: [
    { value: "semester_marks", label: "Semester Marks" },
    { value: "assignment_1", label: "Assignment 1" },
    { value: "test_1", label: "Test 1" },
    { value: "test_2", label: "Test 2" },
    { value: "internal_exam", label: "Internal Exam" },
    { value: "task_1", label: "Task 1 Correction" },
    { value: "task_2", label: "Task 2 Correction" },
    { value: "task_3", label: "Task 3 Correction" },
    { value: "file_management", label: "File Management Drill" },
    { value: "onenote_mastery", label: "OneNote Mastery Drill" },
    { value: "question_bank_archive", label: "Question Bank / Archive" },
    ...commonTopic1Presets,
    ...topic2Presets,
    ...topic4Presets,
    ...nated5SourceLedPresets,
  ],
  n6: [
    { value: "semester_marks", label: "Semester Marks" },
    { value: "assignment_1", label: "Assignment 1" },
    { value: "test_1", label: "Test 1" },
    { value: "test_2", label: "Test 2" },
    { value: "internal_exam", label: "Internal Exam" },
    { value: "task_1", label: "Task 1 Correction" },
    { value: "task_2", label: "Task 2 Correction" },
    { value: "task_3", label: "Task 3 Correction" },
    { value: "file_management", label: "File Management Drill" },
    { value: "onenote_mastery", label: "OneNote Mastery Drill" },
    { value: "question_bank_archive", label: "Question Bank / Archive" },
    ...nated6SourceLedPresets,
  ],
};

export function getAssessmentCodePresets(subjectCode: SubjectCode) {
  return presetsBySubject[subjectCode] ?? [];
}

export function isAllowedAssessmentCode(subjectCode: SubjectCode, assessmentCode: string) {
  const normalized = assessmentCode.trim().toLowerCase();
  return getAssessmentCodePresets(subjectCode).some(
    (preset) => preset.value.toLowerCase() === normalized
  );
}

