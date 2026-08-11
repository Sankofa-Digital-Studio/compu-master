import nated5Data from "@/data/nated5GateSnippets.json";

export type Nated5SourceRole = "primary" | "support" | "assessment";

export type Nated5SourceRef = {
  label: string;
  relative_path: string;
  role: Nated5SourceRole;
};

export type Nated5Gate = {
  releaseState: "ready" | "staged";
  missingSources: string[];
  id: string;
  topic: "Topic 1" | "Topic 2" | "Topic 4" | "Topic 5";
  section: string;
  gateLabel: string;
  learnerTitle: string;
  syllabusFocus: string;
  syllabusSnippet: string[];
  primarySnippet: string[];
  learnerTask: string;
  lecturerAssessment: string;
  leakCode: string;
  evidence: string[];
  progression: string[];
  primarySources: Nated5SourceRef[];
  supportSources: Nated5SourceRef[];
  assessmentSources: Nated5SourceRef[];
  dataFolders: string[];
};

export type Nated5ManifestEntry = {
  relativePath: string;
  classification: "primary" | "support" | "assessment" | "data" | "archive" | "exclude";
  used: boolean;
  snippetUsed: boolean;
  sizeBytes: number;
  hash: string;
  reproducibilityStatus: string;
  severity: "info" | "warning" | "critical";
  artifactIds: string[];
  promotedGateIds: string[];
};

export type Nated5StagedSourceGroup = {
  id: string;
  topic: "Topic 5";
  section: string;
  title: string;
  readiness: "warning";
  warning: string;
  sources: Nated5SourceRef[];
  missingSources: string[];
  snippetPreview: string[];
};

export const nated5Gates = nated5Data.gates as Nated5Gate[];
export const nated5ReadyGates = nated5Gates.filter((gate) => gate.releaseState === "ready");
export const nated5StagedGates = nated5Gates.filter((gate) => gate.releaseState === "staged");
export const nated5Manifest = nated5Data.manifest as Nated5ManifestEntry[];
export const nated5GeneratedAt = nated5Data.generatedAt;
export const nated5SyllabusSource = nated5Data.syllabusSource;
export const nated5Strategy = nated5Data.strategy;
export const nated5PastPaperMastery = nated5Data.pastPaperMastery;
export const nated5ExternalPrimaryEvidence = nated5Data.externalPrimaryEvidence;
export const nated5Topic5StagedSources = nated5Data.topic5StagedSources as Nated5StagedSourceGroup[];

export function nated5PublicArtifactHref(path: "learner" | "lecturer" | "manifest" | "critic" | "exam") {
  switch (path) {
    case "learner":
      return "/nated5/learner-gates.html";
    case "lecturer":
      return "/nated5/Nated_5_Lecturer_Gate_Pack.docx";
    case "manifest":
      return "/nated5/nated5-content-manifest.md";
    case "critic":
      return "/nated5/nated5-critic-loop.md";
    case "exam":
      return "/nated5/nated5-exam-mastery-outline.md";
  }
}
