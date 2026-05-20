import catData from "@/data/catGateSnippets.json";

export type CatSourceRole = "primary" | "support" | "assessment";

export type CatSourceRef = {
  label: string;
  relative_path: string;
  role: CatSourceRole;
};

export type CatGate = {
  id: string;
  paper: string;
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
  simulatorFocus: string[];
  primarySources: CatSourceRef[];
  supportSources: CatSourceRef[];
  assessmentSources: CatSourceRef[];
};

export type CatManifestEntry = {
  relativePath: string;
  classification: "primary" | "support" | "assessment" | "memo" | "data";
  paper: "Paper 1" | "Paper 2" | "Support";
  applicationArea: string;
  used: boolean;
  snippetUsed: boolean;
  sizeBytes: number;
  hash: string;
  reproducibilityStatus: string;
  severity: "info" | "warning" | "critical";
  artifactIds: string[];
  promotedGateIds: string[];
};

export const catGates = catData.gates as CatGate[];
export const catManifest = catData.manifest as CatManifestEntry[];
export const catGeneratedAt = catData.generatedAt;
export const catSourceRoot = catData.sourceRoot;
export const catStrategy = catData.strategy;
export const catFirstWave = catData.firstWave;
export const catStudentAccessRule = catData.studentAccessRule;

export function catPublicArtifactHref(path: "learner" | "lecturer" | "manifest" | "critic") {
  switch (path) {
    case "learner":
      return "/cat/learner-gates.html";
    case "lecturer":
      return "/cat/CAT_Lecturer_Gate_Pack.docx";
    case "manifest":
      return "/cat/cat-content-manifest.md";
    case "critic":
      return "/cat/cat-critic-loop.md";
  }
}
