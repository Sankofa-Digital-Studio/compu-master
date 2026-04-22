import { getSubjectAssets } from "@/lib/contentRegistry";
import type { SubjectCode } from "@/lib/interventionAttempt";

const leakKeywordMap: Record<string, string[]> = {
  formula_structure: ["formula", "spreadsheet", "excel", "calculation", "function"],
  instruction_control: ["instruction", "steps", "guide", "exam", "paper", "workflow"],
  evidence_capture: ["evidence", "proof", "validation", "memo", "checklist", "verification"],
};

function getKeywordsForLeak(leak: string) {
  return leakKeywordMap[leak] ?? [leak.replaceAll("_", " ")];
}

export function getTopLeaks(leakCounts: Record<string, number> | undefined, limit = 3) {
  return Object.entries(leakCounts ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([leak]) => leak);
}

export function buildLowScoreSupportTemplate(
  subjectCode: SubjectCode,
  leakCounts: Record<string, number> | undefined
) {
  const supportAssets = getSubjectAssets(subjectCode);
  const topLeaks = getTopLeaks(leakCounts);

  const scored = supportAssets
    .map((asset) => {
      const blob = `${asset.shortLabel} ${asset.description} ${asset.competencies.join(" ")}`.toLowerCase();
      const score = topLeaks.reduce((sum, leak) => {
        const keywords = getKeywordsForLeak(leak);
        const matched = keywords.some((keyword) => blob.includes(keyword));
        return sum + (matched ? 1 : 0);
      }, 0);
      return { id: asset.id, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.id);

  const fallback = supportAssets.slice(0, 6).map((asset) => asset.id);
  const assetIds = Array.from(new Set(scored.length ? scored : fallback)).slice(0, 6);
  const note = topLeaks.length
    ? `Auto intervention mapped to leaks: ${topLeaks
        .map((leak) => leak.replaceAll("_", " "))
        .join(", ")}. Require screenshot evidence (setup, correction, final output) during recovery.`
    : "Auto intervention assigned after low-score gate. Require screenshot evidence (setup, correction, final output) during recovery.";

  return { assetIds, note, topLeaks };
}

export function getAssetTraceReason(
  assetTitle: string,
  assetDescription: string,
  topLeaks: string[]
) {
  const blob = `${assetTitle} ${assetDescription}`.toLowerCase();
  for (const leak of topLeaks) {
    const keywords = getKeywordsForLeak(leak);
    if (keywords.some((keyword) => blob.includes(keyword))) {
      return `Mapped to ${leak.replaceAll("_", " ")} via keyword match`;
    }
  }
  return "Included as fallback support for the current recovery cycle";
}
