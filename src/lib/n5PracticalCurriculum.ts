import n5PracticalCurriculumData from "@/data/n5PracticalCurriculum.json";

export type N5ProofTaskType =
  | "paper_formula_proof"
  | "paper_inspection_checklist"
  | "true_false_correction"
  | "pbq_practical"
  | "timed_execution"
  | "final_evidence_upload";

export type N5RemediationCategory =
  | "memory_recall"
  | "paper_inspection"
  | "formula_logic"
  | "file_control"
  | "word_layout"
  | "excel_functions"
  | "instruction_control"
  | "time_discipline"
  | "verification_discipline";

export type N5AssessmentMilestoneCode =
  | "assignment_1"
  | "test_1"
  | "internal_exam";

export type N5AssessmentMilestone = {
  code: N5AssessmentMilestoneCode;
  title: string;
  rawTotal: number;
  weightPercent: number;
};

export type N5CurriculumSession = {
  classNo: 1 | 2 | 3;
  focus: string;
  targetSkill: string;
  reasoningRequirement: string;
  proofTask: string;
  lmsExtensionTask: string;
  remediationRule: string;
  n6TransferLink: string;
};

export type N5CurriculumWeek = {
  week: number;
  theme: string;
  milestone: string;
  sessions: N5CurriculumSession[];
};

export type N5CurriculumMilestone = {
  code: string;
  title: string;
  acceptance: string;
  evidence: string;
};

export type N5PracticalCurriculum = {
  title: string;
  owner: string;
  examWindow: {
    label: string;
    status: "date_verification_required" | "verified";
    note: string;
  };
  classModel: {
    durationWeeks: string;
    classesPerWeek: number;
    minutesPerClass: number;
    rhythm: string[];
  };
  assessmentModel: N5AssessmentMilestone[];
  qualificationThresholdPercent: number;
  remediationCategories: N5RemediationCategory[];
  proofTaskTypes: N5ProofTaskType[];
  weeks: N5CurriculumWeek[];
  milestones: N5CurriculumMilestone[];
};

export const n5PracticalCurriculum =
  n5PracticalCurriculumData as N5PracticalCurriculum;

export const n5CurriculumWeeks = n5PracticalCurriculum.weeks;
export const n5CurriculumMilestones = n5PracticalCurriculum.milestones;
export const n5CurriculumAssessmentModel = n5PracticalCurriculum.assessmentModel;

export function getN5CurriculumWeek(week: number) {
  return n5CurriculumWeeks.find((item) => item.week === week) ?? null;
}

export function getN5CurriculumSession(week: number, classNo: 1 | 2 | 3) {
  return getN5CurriculumWeek(week)?.sessions.find(
    (session) => session.classNo === classNo
  ) ?? null;
}

export function getN5CurriculumCurrentFocus() {
  const week = n5CurriculumWeeks[0] ?? null;
  const session = week?.sessions[0] ?? null;

  if (!week || !session) {
    return null;
  }

  return {
    ...session,
    week: week.week,
    title: week.theme,
    classFocus: session.focus,
  };
}

export function getN5CurriculumTotals() {
  const weekCount = n5CurriculumWeeks.length;
  const classCount = n5CurriculumWeeks.reduce(
    (total, week) => total + week.sessions.length,
    0
  );
  const requiredMinutes =
    classCount * n5PracticalCurriculum.classModel.minutesPerClass;

  return {
    weekCount,
    classCount,
    requiredMinutes,
    requiredHours: Number((requiredMinutes / 60).toFixed(1)),
  };
}
export type N5ProofEvidenceMode =
  | "written_reasoning"
  | "annotated_inspection"
  | "corrected_statement"
  | "practical_artifact"
  | "timed_log"
  | "upload_receipt";

export type N5ProofTaskModel = {
  type: N5ProofTaskType;
  label: string;
  purpose: string;
  learnerEvidence: N5ProofEvidenceMode[];
  lecturerChecks: string[];
  lmsSignals: N5RemediationCategory[];
  passStandard: string;
  n6TransferValue: string;
};

export const n5ProofTaskModels: Record<N5ProofTaskType, N5ProofTaskModel> = {
  paper_formula_proof: {
    type: "paper_formula_proof",
    label: "Paper Formula Proof",
    purpose: "Prove formula logic before Excel execution so marks reflect reasoning, not menu-hunting.",
    learnerEvidence: ["written_reasoning"],
    lecturerChecks: ["function selected", "arguments named", "references justified", "expected output predicted"],
    lmsSignals: ["formula_logic", "excel_functions", "verification_discipline"],
    passStandard: "Learner writes a valid formula, explains each argument, and predicts likely error points.",
    n6TransferValue: "N6 spreadsheet tasks become larger, but the formula anatomy and fault-tracing method is the same.",
  },
  paper_inspection_checklist: {
    type: "paper_inspection_checklist",
    label: "Paper Inspection Checklist",
    purpose: "Train learners to identify mark-bearing layout, file, and output evidence before clicking.",
    learnerEvidence: ["annotated_inspection"],
    lecturerChecks: ["command verbs marked", "output evidence circled", "trap risk named", "application chosen"],
    lmsSignals: ["paper_inspection", "instruction_control", "word_layout", "file_control"],
    passStandard: "Learner annotates what must be produced, where evidence appears, and what mistake would lose marks.",
    n6TransferValue: "N6 unseen tasks require the same inspection discipline under harder wording.",
  },
  true_false_correction: {
    type: "true_false_correction",
    label: "True/False Correction",
    purpose: "Convert theory recall into corrected exam language instead of guessing true or false.",
    learnerEvidence: ["corrected_statement", "written_reasoning"],
    lecturerChecks: ["false item corrected", "concept stated precisely", "example or consequence included"],
    lmsSignals: ["memory_recall", "instruction_control", "verification_discipline"],
    passStandard: "Learner corrects the statement and explains why the correction changes the answer.",
    n6TransferValue: "Concept correction supports N6 theory explanation and practical fault diagnosis.",
  },
  pbq_practical: {
    type: "pbq_practical",
    label: "PBQ Practical",
    purpose: "Represent scenario-based Word, Excel, OneNote, and file-management practical work.",
    learnerEvidence: ["practical_artifact", "written_reasoning"],
    lecturerChecks: ["scenario decoded", "correct app selected", "artifact produced", "method justified"],
    lmsSignals: ["word_layout", "excel_functions", "file_control", "instruction_control"],
    passStandard: "Learner completes the practical output and can explain the method used to earn marks.",
    n6TransferValue: "PBQs are the bridge from isolated N5 skills to integrated N6 workflows.",
  },
  timed_execution: {
    type: "timed_execution",
    label: "Timed Execution",
    purpose: "Measure whether method, accuracy, and verification survive under test timing.",
    learnerEvidence: ["timed_log", "practical_artifact"],
    lecturerChecks: ["start plan captured", "checkpoint used", "final verification completed", "time leak recorded"],
    lmsSignals: ["time_discipline", "verification_discipline", "instruction_control"],
    passStandard: "Learner completes the task within the limit and records what was checked before submission.",
    n6TransferValue: "N6 pressure increases, so timing discipline must be built in N5.",
  },
  final_evidence_upload: {
    type: "final_evidence_upload",
    label: "Final Evidence Upload",
    purpose: "Make final proof auditable: file name, artifact, screenshot/checklist, and reflection are linked.",
    learnerEvidence: ["upload_receipt", "practical_artifact", "written_reasoning"],
    lecturerChecks: ["correct file submitted", "naming convention followed", "evidence complete", "reflection matches performance"],
    lmsSignals: ["file_control", "verification_discipline", "paper_inspection"],
    passStandard: "Learner submits the correct evidence package and can defend why it proves readiness.",
    n6TransferValue: "Evidence control prevents N6 integration work from becoming untraceable.",
  },
};

export function getN5ProofTaskModel(type: N5ProofTaskType) {
  return n5ProofTaskModels[type];
}

export function getN5ProofTaskModelsForSession(session: N5CurriculumSession) {
  const text = `${session.focus} ${session.proofTask} ${session.lmsExtensionTask}`.toLowerCase();
  return n5PracticalCurriculum.proofTaskTypes
    .map((type) => n5ProofTaskModels[type])
    .filter((model) => {
      if (model.type === "paper_formula_proof") return /formula|function|reference/.test(text);
      if (model.type === "paper_inspection_checklist") return /inspect|checklist|annotate|paper/.test(text);
      if (model.type === "true_false_correction") return /true\/false|correct/.test(text);
      if (model.type === "pbq_practical") return /pbq|practical|scenario/.test(text);
      if (model.type === "timed_execution") return /timed|time/.test(text);
      if (model.type === "final_evidence_upload") return /upload|evidence|submit|file/.test(text);
      return false;
    });
}

