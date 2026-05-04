import type { SubjectCode } from "@/lib/interventionAttempt";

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

const presetsBySubject: Record<SubjectCode, AssessmentCodePreset[]> = {
  cat: [
    { value: "semester_marks", label: "Semester Marks" },
    { value: "task_1", label: "Task 1 Correction" },
    { value: "task_2", label: "Task 2 Correction" },
    { value: "task_3", label: "Task 3 Correction" },
    { value: "file_management", label: "File Management Drill" },
    { value: "onenote_mastery", label: "OneNote Mastery Drill" },
    { value: "question_bank_archive", label: "Question Bank / Archive" },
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

