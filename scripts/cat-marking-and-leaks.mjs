import catData from "../src/data/catGateSnippets.json" with { type: "json" };

const evidenceScore = 10;
const progressionScore = 10;
const explanationScore = 20;
const simulatorScore = 20;
const conceptScore = 20;

const gateRubrics = {
  "cat-gate-file-evidence": {
    leakCode: "SCREENSHOT_EVIDENCE",
    requiredTerms: ["file", "path", "screenshot", "metadata", "evidence"],
    recoveryPath:
      "Repeat C01: identify the evidence type, capture proof in sequence, and explain which mark loss it prevents.",
  },
  "cat-gate-theory-pressure": {
    leakCode: "THEORY_EXPLANATION",
    requiredTerms: ["term", "scenario", "explain", "consequence", "marks"],
    recoveryPath:
      "Repeat C06: decode the command word, use exact CAT terminology, and write the scenario consequence in full sentences.",
  },
};

function normalizeText(value) {
  return String(value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

function buildReadinessBand(percentage) {
  if (percentage >= 80) return "exam_ready";
  if (percentage >= 60) return "developing";
  if (percentage >= 40) return "unstable";
  return "critical";
}

function buildLeakCounts(leakCodes) {
  return leakCodes.reduce((counts, leakCode) => {
    counts[leakCode] = (counts[leakCode] ?? 0) + 1;
    return counts;
  }, {});
}

function combinedResponse(submission) {
  return normalizeText(
    [
      submission.explanation,
      submission.simulatorReflection,
      submission.iedReflection,
      ...(submission.shortAnswers ?? []),
    ].join(" ")
  );
}

export function markCatGateSubmission(submission) {
  const gate = catData.gates.find((item) => item.id === submission.gateId);
  if (!gate) {
    throw new Error(`Unknown CAT gate: ${submission.gateId}`);
  }

  const rubric = gateRubrics[gate.id];
  const submittedEvidence = new Set(submission.evidence ?? []);
  const missingEvidence = gate.evidence.filter((item) => !submittedEvidence.has(item));
  const evidenceMarks = Math.max(0, gate.evidence.length - missingEvidence.length) * evidenceScore;
  const progressionMarks = submission.progressionConfirmed ? progressionScore : 0;
  const explanationMarks = (submission.explanation ?? "").trim().length >= 80 ? explanationScore : 0;
  const simulatorMarks = submission.simulatorDecisionCorrect ? simulatorScore : 0;
  const response = combinedResponse(submission);
  const missingCatTerms = (rubric?.requiredTerms ?? []).filter((term) => !response.includes(term));
  const conceptMarks = rubric
    ? Math.round(
        ((rubric.requiredTerms.length - missingCatTerms.length) / rubric.requiredTerms.length) *
          conceptScore
      )
    : 0;
  const total = evidenceMarks + progressionMarks + explanationMarks + simulatorMarks + conceptMarks;
  const possible = gate.evidence.length * evidenceScore + progressionScore + explanationScore + simulatorScore + conceptScore;
  const percentage = Math.round((total / possible) * 100);

  const leakCodes = [];
  if (missingEvidence.length) leakCodes.push(gate.leakCode);
  if (!submission.progressionConfirmed) leakCodes.push("TIME_DISCIPLINE");
  if (explanationMarks === 0) leakCodes.push("THEORY_EXPLANATION");
  if (simulatorMarks === 0) leakCodes.push("INSTRUCTION_CONTROL");
  if (missingCatTerms.length) leakCodes.push(rubric?.leakCode ?? gate.leakCode);
  if (!(submission.iedReflection ?? "").trim()) leakCodes.push("INTEGRATION_CONTROL");
  const uniqueLeakCodes = Array.from(new Set(leakCodes));

  return {
    gateId: gate.id,
    total,
    possible,
    percentage,
    readinessBand: buildReadinessBand(percentage),
    missingEvidence,
    missingCatTerms,
    leakCodes: uniqueLeakCodes,
    leakCounts: buildLeakCounts(leakCodes),
    recommendedFocus: uniqueLeakCodes.slice(0, 3),
    misconceptionFeedback:
      missingCatTerms.length > 0
        ? [
            `Missing CAT language: ${missingCatTerms.join(", ")}.`,
            "Rewrite the answer with the evidence, scenario clue, and NSC mark logic before release.",
          ]
        : [],
    nextPath:
      percentage >= 80
        ? "Ready for the next CAT source-led gate or IED integration task."
        : rubric?.recoveryPath ?? `Repeat ${gate.gateLabel}: correct ${uniqueLeakCodes.join(", ")}.`,
  };
}

function runSelfTest() {
  for (const gate of catData.gates) {
    const pass = markCatGateSubmission({
      gateId: gate.id,
      evidence: gate.evidence,
      progressionConfirmed: true,
      simulatorDecisionCorrect: true,
      explanation:
        "The student identifies the file path screenshot metadata evidence or CAT term scenario explain consequence marks, then explains why it is markable.",
      simulatorReflection:
        "The simulator answer names the evidence or command word and links it to the CAT paper scenario.",
      iedReflection:
        "The IED task connects the gate to a later Word, Excel, Access, HTML, or theory decision.",
      shortAnswers: ["file path screenshot metadata evidence term scenario explain consequence marks"],
    });
    if (pass.percentage !== 100 || pass.leakCodes.length !== 0) {
      throw new Error(`Expected complete CAT submission to score 100% for ${gate.id}.`);
    }
  }

  const fail = markCatGateSubmission({
    gateId: "cat-gate-file-evidence",
    evidence: [],
    progressionConfirmed: false,
    simulatorDecisionCorrect: false,
    explanation: "Too short.",
  });
  if (fail.percentage >= 80 || !fail.leakCodes.includes("SCREENSHOT_EVIDENCE")) {
    throw new Error("Expected incomplete CAT submission to fail with screenshot evidence leak.");
  }
  if (!fail.readinessBand || !fail.leakCounts || !Array.isArray(fail.recommendedFocus)) {
    throw new Error("Expected CAT marking to return readiness band, leak counts, and focus routing.");
  }
  if (!fail.misconceptionFeedback.length || !fail.missingCatTerms.includes("file")) {
    throw new Error("Expected CAT marking to expose missing CAT language feedback.");
  }

  console.log(`CAT marking and leak self-test passed for ${catData.gates.length} gates.`);
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
}
