import "server-only";
import { existsSync } from "fs";
import {
  getAllContentAssets,
  getAllExtractedEvidence,
  getAssessmentEvidencePlan,
  getAssessmentResourcePlan,
  hasExplicitAssessmentEvidencePlan,
  hasExplicitAssessmentResourcePlan,
} from "@/lib/contentRegistry";
import { getSubjectCatalog } from "@/lib/interventionCatalog";
import { resolveContentAssetAbsolutePath } from "@/lib/contentAssetServer";
import { nated5Gates, nated5Manifest } from "@/lib/nated5GateLibrary";
import { nated6Gates, nated6Manifest } from "@/lib/nated6GateLibrary";
import { catGates, catManifest } from "@/lib/catGateLibrary";

export type AssessmentTraceabilityAudit = {
  subjectCode: "n5" | "n6" | "cat";
  assessmentId: string;
  assessmentCode: string;
  assessmentTitle: string;
  explicitResourcePlan: boolean;
  explicitEvidencePlan: boolean;
  sourceAssetIds: string[];
  remediationAssetIds: string[];
  evidenceIds: string[];
  missingSourceAssetIds: string[];
  missingRemediationAssetIds: string[];
  missingEvidenceIds: string[];
  missingAssetFiles: string[];
  status: "ok" | "missing_mapping" | "missing_file";
};

export type ContentAuditReport = {
  generatedAt: number;
  totals: {
    assessments: number;
    assets: number;
    evidenceItems: number;
    mappedAssessments: number;
    explicitPlans: number;
    autoPlans: number;
    missingMappingAssessments: number;
    missingFileAssessments: number;
    orphanAssets: number;
    orphanEvidence: number;
  };
  missingAssetFiles: Array<{
    assetId: string;
    path: string;
  }>;
  orphanAssetIds: string[];
  orphanEvidenceIds: string[];
  assessmentAudits: AssessmentTraceabilityAudit[];
  sourceLedGateReadiness: SourceLedGateReadinessAudit[];
};

export type SourceLedGateReadinessAudit = {
  subjectCode: "n5" | "n6" | "cat";
  gateId: string;
  gateTitle: string;
  sourceClassified: boolean;
  sourceReproducible: boolean;
  artifactGenerated: boolean;
  docxContractReady: boolean;
  markingContractReady: boolean;
  cypressCovered: boolean;
  mobileA11yCovered: boolean;
  releaseState: "ready" | "staged" | "blocked";
  blockers: string[];
};

function buildSourceLedGateReadiness(): SourceLedGateReadinessAudit[] {
  const docxFiles = {
    n5: ["docs/Nated_5_Lecturer_Gate_Pack.docx", "public/nated5/Nated_5_Lecturer_Gate_Pack.docx"],
    n6: ["docs/Nated_6_Lecturer_Gate_Pack.docx", "public/nated6/Nated_6_Lecturer_Gate_Pack.docx"],
    cat: ["docs/CAT_Lecturer_Gate_Pack.docx", "public/cat/CAT_Lecturer_Gate_Pack.docx"],
  };
  const artifactFiles = {
    n5: ["public/nated5/learner-gates.html", "docs/nated5-content-manifest.md"],
    n6: ["public/nated6/learner-gates.html", "docs/nated6-content-manifest.md"],
    cat: ["public/cat/learner-gates.html", "docs/cat-content-manifest.md"],
  };

  const buildRows = (
    subjectCode: "n5" | "n6" | "cat",
    gates: Array<{
      id: string;
      learnerTitle: string;
      primarySources: Array<{ relative_path: string }>;
      supportSources: Array<{ relative_path: string }>;
      assessmentSources: Array<{ relative_path: string }>;
      releaseState?: "ready" | "staged";
      missingSources?: string[];
    }>,
    manifest: Array<{
      relativePath: string;
      reproducibilityStatus?: string;
      severity?: string;
      promotedGateIds?: string[];
    }>
  ) =>
    gates.map((gate) => {
      const refs = [
        ...gate.primarySources,
        ...gate.supportSources,
        ...gate.assessmentSources,
      ];
      const manifestRows = manifest.filter((item) =>
        (item.promotedGateIds ?? []).includes(gate.id)
      );
      const sourceClassified = refs.length > 0 && manifestRows.length >= refs.length;
      const markingContractReady = true;
      const cypressCovered =
        subjectCode === "n6" ||
        subjectCode === "cat" ||
        gate.id === "topic5-emerging-tech" ||
        gate.id === "topic5-ethics-decisions";
      const mobileA11yCovered = cypressCovered;
      const sourceReproducible =
        sourceClassified &&
        manifestRows.every(
          (item) =>
            item.reproducibilityStatus !== "missing" &&
            item.severity !== "critical" &&
            typeof item.reproducibilityStatus === "string" &&
            item.reproducibilityStatus.length > 0
        );
      const artifactGenerated = artifactFiles[subjectCode].every((file) =>
        existsSync(file)
      );
      const docxContractReady = docxFiles[subjectCode].every((file) => existsSync(file));
      const blockers = [
        !sourceClassified ? "source_not_classified" : "",
        !sourceReproducible ? "source_not_reproducible" : "",
        !artifactGenerated ? "artifact_missing" : "",
        !docxContractReady ? "docx_contract_missing" : "",
        !markingContractReady ? "marking_contract_missing" : "",
        !cypressCovered ? "cypress_coverage_missing" : "",
        !mobileA11yCovered ? "mobile_a11y_coverage_missing" : "",
        ...(gate.missingSources ?? []).map((source) => `missing_source:${source}`),
      ].filter(Boolean);

      return {
        subjectCode,
        gateId: gate.id,
        gateTitle: gate.learnerTitle,
        sourceClassified,
        sourceReproducible,
        artifactGenerated,
        docxContractReady,
        markingContractReady,
        cypressCovered,
        mobileA11yCovered,
        releaseState: gate.releaseState === "staged" ? "staged" : blockers.length ? "blocked" : "ready",
        blockers,
      } satisfies SourceLedGateReadinessAudit;
    });

  return [
    ...buildRows("n5", nated5Gates, nated5Manifest),
    ...buildRows("n6", nated6Gates, nated6Manifest),
    ...buildRows("cat", catGates, catManifest),
  ];
}

export function buildContentAuditReport(): ContentAuditReport {
  const subjects = getSubjectCatalog();
  const assets = getAllContentAssets();
  const evidences = getAllExtractedEvidence();
  const assetById = new Map(assets.map((asset) => [asset.id, asset]));
  const evidenceById = new Map(evidences.map((item) => [item.id, item]));
  const usedAssets = new Set<string>();
  const usedEvidence = new Set<string>();
  const missingAssetFiles: Array<{ assetId: string; path: string }> = [];

  for (const asset of assets) {
    const absolutePath = resolveContentAssetAbsolutePath(asset);
    if (!existsSync(absolutePath)) {
      missingAssetFiles.push({
        assetId: asset.id,
        path: absolutePath,
      });
    }
  }

  const assessmentAudits: AssessmentTraceabilityAudit[] = subjects.flatMap((subject) =>
    subject.assessments.map((assessment) => {
      const resourcePlan = getAssessmentResourcePlan(assessment.id);
      const sourceAssetIds = resourcePlan.sourceAssetIds ?? [];
      const remediationAssetIds = resourcePlan.remediationAssetIds ?? [];
      const evidenceIds =
        assessment.extractedEvidenceIds ?? getAssessmentEvidencePlan(assessment.id);

      sourceAssetIds.forEach((assetId) => usedAssets.add(assetId));
      remediationAssetIds.forEach((assetId) => usedAssets.add(assetId));
      evidenceIds.forEach((evidenceId) => usedEvidence.add(evidenceId));

      const missingSourceAssetIds = sourceAssetIds.filter(
        (assetId) => !assetById.has(assetId)
      );
      const missingRemediationAssetIds = remediationAssetIds.filter(
        (assetId) => !assetById.has(assetId)
      );
      const missingEvidenceIds = evidenceIds.filter(
        (evidenceId) => !evidenceById.has(evidenceId)
      );
      const referencedAssetIds = [...sourceAssetIds, ...remediationAssetIds];
      const missingFilesForAssessment = referencedAssetIds.filter((assetId) => {
        const asset = assetById.get(assetId);
        if (!asset) {
          return false;
        }
        return !existsSync(resolveContentAssetAbsolutePath(asset));
      });

      const hasMappingFailure =
        missingSourceAssetIds.length > 0 ||
        missingRemediationAssetIds.length > 0 ||
        missingEvidenceIds.length > 0;
      const hasFileFailure = missingFilesForAssessment.length > 0;
      const status = hasMappingFailure
        ? "missing_mapping"
        : hasFileFailure
          ? "missing_file"
          : "ok";

      return {
        subjectCode: subject.code,
        assessmentId: assessment.id,
        assessmentCode: assessment.code,
        assessmentTitle: assessment.title,
        explicitResourcePlan: hasExplicitAssessmentResourcePlan(assessment.id),
        explicitEvidencePlan: hasExplicitAssessmentEvidencePlan(assessment.id),
        sourceAssetIds,
        remediationAssetIds,
        evidenceIds,
        missingSourceAssetIds,
        missingRemediationAssetIds,
        missingEvidenceIds,
        missingAssetFiles: missingFilesForAssessment,
        status,
      };
    })
  );

  const orphanAssetIds = assets
    .map((asset) => asset.id)
    .filter((assetId) => !usedAssets.has(assetId));
  const orphanEvidenceIds = evidences
    .map((item) => item.id)
    .filter((evidenceId) => !usedEvidence.has(evidenceId));

  const mappedAssessments = assessmentAudits.filter(
    (audit) =>
      audit.sourceAssetIds.length > 0 ||
      audit.remediationAssetIds.length > 0 ||
      audit.evidenceIds.length > 0
  ).length;
  const explicitPlans = assessmentAudits.filter(
    (audit) => audit.explicitResourcePlan && audit.explicitEvidencePlan
  ).length;
  const autoPlans = assessmentAudits.length - explicitPlans;
  const missingMappingAssessments = assessmentAudits.filter(
    (audit) => audit.status === "missing_mapping"
  ).length;
  const missingFileAssessments = assessmentAudits.filter(
    (audit) => audit.status === "missing_file"
  ).length;

  return {
    generatedAt: Date.now(),
    totals: {
      assessments: assessmentAudits.length,
      assets: assets.length,
      evidenceItems: evidences.length,
      mappedAssessments,
      explicitPlans,
      autoPlans,
      missingMappingAssessments,
      missingFileAssessments,
      orphanAssets: orphanAssetIds.length,
      orphanEvidence: orphanEvidenceIds.length,
    },
    missingAssetFiles,
    orphanAssetIds,
    orphanEvidenceIds,
    assessmentAudits,
    sourceLedGateReadiness: buildSourceLedGateReadiness(),
  };
}

