import { catAssessments } from "@/lib/catIntervention";
import { n5Assessments } from "@/lib/n5Intervention";
import { leakGuidance as n5LeakGuidance } from "@/lib/n5Intervention";
import { n6Assessments } from "@/lib/n6Intervention";
import type { InterventionAssessment } from "@/lib/n5Intervention";
import type { LeakCode, SubjectCode } from "@/lib/interventionAttempt";

export type InterventionSubjectDefinition = {
  code: SubjectCode;
  title: string;
  description: string;
  assessments: InterventionAssessment[];
};

export const interventionCatalog: Record<SubjectCode, InterventionSubjectDefinition> = {
  n5: {
    code: "n5",
    title: "Computer Practice N5",
    description:
      "Vocational computer practice stream focused on theory, Word, spreadsheet control, and practical exam discipline.",
    assessments: n5Assessments,
  },
  n6: {
    code: "n6",
    title: "Computer Practice N6",
    description:
      "Higher-theory and advanced practical stream with notebook workflow, cloud collaboration, and communication technologies.",
    assessments: n6Assessments,
  },
  cat: {
    code: "cat",
    title: "CAT Grade 12",
    description:
      "NSC-aligned stream with Paper 1 practical and Paper 2 theory control across Word, Excel, Database, HTML, and integration.",
    assessments: catAssessments,
  },
};

export const interventionLeakGuidance: Partial<
  Record<LeakCode, { title: string; action: string }>
> = {
  ...n5LeakGuidance,
  NOTEBOOK_WORKFLOW: {
    title: "Notebook workflow",
    action: "Rebuild the OneNote or notebook sequence until navigation, capture, and evidence habits are stable.",
  },
  COMMUNICATION_THEORY: {
    title: "Communication theory",
    action: "Drill core terminology for synchronous, asynchronous, network, and communication concepts in short timed blocks.",
  },
  CLOUD_COLLAB: {
    title: "Cloud collaboration",
    action: "Re-teach sharing permissions, access control, and collaborative workflow checks before timed work resumes.",
  },
  DATABASE_LOGIC: {
    title: "Database logic",
    action: "Run query-criteria and calculated-field drills until students can explain the logic before building the report.",
  },
  HTML_SYNTAX: {
    title: "HTML syntax",
    action: "Return to structure drills for tags, links, tables, and nesting before another integration task.",
  },
  INTEGRATION_CONTROL: {
    title: "Integration control",
    action: "Assign controlled cross-application tasks so students prove they can move evidence and outputs correctly across tools.",
  },
  THEORY_EXPLANATION: {
    title: "Theory explanation",
    action: "Force short written responses in correct subject terminology instead of one-word recall answers.",
  },
  SCREENSHOT_EVIDENCE: {
    title: "Screenshot evidence",
    action: "Require evidence capture and naming discipline on every practical attempt until it becomes automatic.",
  },
};

export function getSubjectCatalog() {
  return Object.values(interventionCatalog);
}

export function getSubjectDefinition(subjectCode: SubjectCode) {
  return interventionCatalog[subjectCode];
}

export function getDefaultAssessmentId(subjectCode: SubjectCode) {
  return interventionCatalog[subjectCode].assessments[0]?.id ?? "";
}

export function findAssessment(
  subjectCode: SubjectCode,
  assessmentId: string
) {
  return interventionCatalog[subjectCode].assessments.find(
    (assessment) => assessment.id === assessmentId
  );
}

export function resolveSubjectCode(
  subjectCode?: string | null,
  assessmentId?: string | null
): SubjectCode {
  if (subjectCode === "n5" || subjectCode === "n6" || subjectCode === "cat") {
    return subjectCode;
  }

  if (assessmentId) {
    for (const candidate of Object.values(interventionCatalog)) {
      if (candidate.assessments.some((assessment) => assessment.id === assessmentId)) {
        return candidate.code;
      }
    }
  }

  return "n5";
}
