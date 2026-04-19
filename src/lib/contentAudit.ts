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
};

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
  };
}

