import nated6Data from "@/data/nated6GateSnippets.json";

export type Nated6SourceRole = "primary" | "support" | "assessment";

export type Nated6SourceRef = {
  label: string;
  relative_path: string;
  role: Nated6SourceRole;
};

export type Nated6Gate = {
  releaseState: "ready" | "staged";
  missingSources: string[];
  id: string;
  moduleId: string;
  moduleTitle: string;
  gateLabel: string;
  learnerTitle: string;
  integrationFocus: string;
  primarySnippet: string[];
  learnerTask: string;
  lecturerAssessment: string;
  leakCode: string;
  evidence: string[];
  progression: string[];
  excellenceLayer: string[];
  primarySources: Nated6SourceRef[];
  supportSources: Nated6SourceRef[];
  assessmentSources: Nated6SourceRef[];
};

export type Nated6ManifestEntry = {
  relativePath: string;
  classification: "primary" | "support" | "assessment" | "data" | "archive";
  used: boolean;
  snippetUsed: boolean;
  sizeBytes: number;
  hash: string;
  reproducibilityStatus: string;
  severity: "info" | "warning" | "critical";
  artifactIds: string[];
  promotedGateIds: string[];
};

export const nated6Gates = nated6Data.gates as Nated6Gate[];
export const nated6ReadyGates = nated6Gates.filter((gate) => gate.releaseState === "ready");
export const nated6StagedGates = nated6Gates.filter((gate) => gate.releaseState === "staged");
export const nated6Manifest = nated6Data.manifest as Nated6ManifestEntry[];
export const nated6GeneratedAt = nated6Data.generatedAt;
export const nated6SyllabusSource = nated6Data.syllabusSource;
export const nated6Strategy = nated6Data.strategy;
export const nated6PastPaperMastery = nated6Data.pastPaperMastery;

export function nated6PublicArtifactHref(path: "learner" | "lecturer" | "manifest" | "critic" | "exam") {
  switch (path) {
    case "learner":
      return "/nated6/learner-gates.html";
    case "lecturer":
      return "/nated6/Nated_6_Lecturer_Gate_Pack.docx";
    case "manifest":
      return "/nated6/nated6-content-manifest.md";
    case "critic":
      return "/nated6/nated6-critic-loop.md";
    case "exam":
      return "/nated6/nated6-exam-mastery-outline.md";
  }
}
