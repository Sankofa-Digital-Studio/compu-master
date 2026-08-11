import fs from "node:fs";
import path from "node:path";
import nated5Data from "../src/data/nated5GateSnippets.json" with { type: "json" };

const root = process.cwd();
const outDir = path.join(root, "docs", "source-maps");
const jsonPath = path.join(outDir, "nated5-source-to-skill-matrix.json");
const csvPath = path.join(outDir, "nated5-source-to-skill-matrix.csv");

function uniq(items) {
  return [...new Set(items.filter(Boolean))];
}

function inferSkill(gate) {
  const text = `${gate.learnerTitle} ${gate.syllabusFocus} ${gate.learnerTask} ${gate.leakCode}`.toLowerCase();
  if (/excel|spreadsheet|formula|function|chart|sort|filter/.test(text)) return "Excel reasoning and spreadsheet execution";
  if (/word|mail merge|document|layout|tab|page|header|footer/.test(text)) return "Word production and output control";
  if (/notebook|onenote|file|folder|evidence/.test(text)) return "OneNote and file evidence control";
  if (/network|internet|web|cyber|ethic|ict|system|hardware|software/.test(text)) return "Theory interpretation and scenario reasoning";
  return "Integrated Computer Practice reasoning";
}

function inferHardness(gate, role) {
  const title = `${gate.learnerTitle} ${gate.gateLabel}`.toLowerCase();
  if (/mastery|300|150/.test(title)) return "hard";
  if (role === "assessment") return "intermediate";
  if (/worked|weak|guide/.test(title)) return "easy";
  if (/challenge|pbq|exam/.test(`${gate.learnerTask} ${gate.lecturerAssessment}`.toLowerCase())) return "intermediate";
  return "intro";
}

function judgementForSource(source, manifest, gate) {
  if (!manifest) return "cherry-pick";
  if (manifest.severity === "critical") return "remove";
  if (source.role === "primary" && gate.releaseState === "ready") return "value_add";
  if (source.role === "assessment") return "value_add";
  if (source.role === "support" && manifest.used) return "cherry-pick";
  return "redundant";
}

function valueScore(judgement, source) {
  if (judgement === "value_add") return source.role === "primary" ? 5 : 4;
  if (judgement === "cherry-pick") return 3;
  if (judgement === "redundant") return 2;
  return 1;
}

const manifestByPath = new Map((nated5Data.manifest ?? []).map((item) => [item.relativePath, item]));
const rows = [];

for (const gate of nated5Data.gates ?? []) {
  const sources = [
    ...(gate.primarySources ?? []),
    ...(gate.supportSources ?? []),
    ...(gate.assessmentSources ?? []),
  ];
  for (const source of sources) {
    const localRelativePath = source.relative_path?.replace(`${nated5Data.sourceRoot}/`, "");
    const manifest = manifestByPath.get(localRelativePath) ?? manifestByPath.get(source.relative_path);
    const judgement = judgementForSource(source, manifest, gate);
    rows.push({
      level: "N5",
      subject: "Computer Practice",
      topic: gate.topic,
      section: gate.section,
      gateId: gate.id,
      gateLabel: gate.gateLabel,
      learnerTitle: gate.learnerTitle,
      sourceLabel: source.label,
      sourcePath: source.relative_path,
      sourceRole: source.role,
      skill: inferSkill(gate),
      hardness: inferHardness(gate, source.role),
      syllabusAlignment: gate.syllabusFocus,
      assessmentUse: gate.lecturerAssessment,
      remediationUse: uniq([gate.leakCode, ...(gate.progression ?? [])]).join(" | "),
      reasoningEvidence: (gate.evidence ?? []).join(" | "),
      valueJudgement: judgement,
      valueScore: valueScore(judgement, source),
      hash: manifest?.hash ?? "",
      reproducibilityStatus: manifest?.reproducibilityStatus ?? "external_or_unverified",
      snippetUsed: Boolean(manifest?.snippetUsed || source.role === "primary"),
      duplicatePolicy: manifest?.hash ? "deduplicated_by_hash_and_gate_role" : "deduplicated_by_stable_source_path",
    });
  }
}

rows.sort((a, b) => a.topic.localeCompare(b.topic) || a.section.localeCompare(b.section) || a.sourcePath.localeCompare(b.sourcePath));

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const headers = Object.keys(rows[0] ?? {});
const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(","))].join("\n");

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(jsonPath, JSON.stringify({
  generatedAt: new Date().toISOString(),
  bundle: "Bundle 2 - source-to-skill map",
  acceptance: "Every promoted N5 source maps to level, subject, topic, skill, hardness, assessment use, and remediation use.",
  rowCount: rows.length,
  gateCount: (nated5Data.gates ?? []).length,
  sourceRoot: nated5Data.sourceRoot,
  rows,
}, null, 2));
fs.writeFileSync(csvPath, csv);
console.log(`Generated ${rows.length} source-to-skill rows.`);
console.log(jsonPath);
console.log(csvPath);

