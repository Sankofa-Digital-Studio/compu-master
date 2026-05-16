import nated5Data from "../src/data/nated5GateSnippets.json" with { type: "json" };

const requiredEvidenceScore = 10;
const progressionScore = 10;
const explanationScore = 10;
const scenarioConceptScore = 20;

const topic5Rubrics = {
  "topic5-emerging-tech": {
    requiredTerms: ["emerging technology", "scenario", "impact", "benefit"],
    misconceptionFeedback: [
      "Do not name a technology without explaining the scenario clue.",
      "Separate the benefit from the risk before choosing the final answer.",
    ],
    recoveryPath:
      "Repeat Topic 5 emerging technology control: name the technology, explain the scenario impact, and separate benefit from risk.",
  },
  "topic5-ict-impact": {
    requiredTerms: ["ict", "human", "ethical", "communication"],
    misconceptionFeedback: [
      "Do not write a general opinion; link ICT impact to a human decision or workplace effect.",
      "Use ethical and communication wording before moving to the next gate.",
    ],
    recoveryPath:
      "Repeat Topic 5 ICT impact control: explain the human effect, ethical decision, and communication consequence in examiner language.",
  },
};

function normalizeText(value) {
  return String(value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

function getCombinedResponse(submission) {
  return normalizeText(
    [
      submission.scenarioResponse,
      submission.explanation,
      submission.correctionNote,
      ...(submission.shortAnswers ?? []),
    ].join(" ")
  );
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

export function markNated5GateSubmission(submission) {
  const gate = nated5Data.gates.find((item) => item.id === submission.gateId);
  if (!gate) {
    throw new Error(`Unknown Nated_5 gate: ${submission.gateId}`);
  }
  const rubric = topic5Rubrics[gate.id];

  const submittedEvidence = new Set(submission.evidence ?? []);
  const missingEvidence = gate.evidence.filter((item) => !submittedEvidence.has(item));
  const evidenceMarks =
    Math.max(0, gate.evidence.length - missingEvidence.length) * requiredEvidenceScore;
  const progressionMarks = submission.progressionConfirmed ? progressionScore : 0;
  const explanationMarks = (submission.explanation ?? "").trim().length >= 60 ? explanationScore : 0;
  const combinedResponse = getCombinedResponse(submission);
  const missingScenarioTerms = (rubric?.requiredTerms ?? []).filter(
    (term) => !combinedResponse.includes(term)
  );
  const scenarioConceptMarks = rubric
    ? Math.round(
        ((rubric.requiredTerms.length - missingScenarioTerms.length) /
          rubric.requiredTerms.length) *
          scenarioConceptScore
      )
    : 0;
  const total = evidenceMarks + progressionMarks + explanationMarks + scenarioConceptMarks;
  const possible =
    gate.evidence.length * requiredEvidenceScore +
    progressionScore +
    explanationScore +
    (rubric ? scenarioConceptScore : 0);
  const percentage = Math.round((total / possible) * 100);

  const leakCodes = [];
  if (missingEvidence.length) {
    leakCodes.push(gate.leakCode);
  }
  if (!submission.progressionConfirmed) {
    leakCodes.push("TIME_DISCIPLINE");
  }
  if (explanationMarks === 0) {
    leakCodes.push("INSTRUCTION_CONTROL");
  }
  if (missingScenarioTerms.length) {
    leakCodes.push(gate.leakCode);
  }
  const uniqueLeakCodes = Array.from(new Set(leakCodes));

  return {
    gateId: gate.id,
    total,
    possible,
    percentage,
    readinessBand: buildReadinessBand(percentage),
    missingEvidence,
    missingScenarioTerms,
    leakCodes: uniqueLeakCodes,
    leakCounts: buildLeakCounts(leakCodes),
    recommendedFocus: uniqueLeakCodes.slice(0, 3),
    misconceptionFeedback:
      missingScenarioTerms.length > 0
        ? rubric?.misconceptionFeedback ?? [
            "Use exact scenario language and connect the source clue to the answer.",
          ]
        : [],
    nextPath:
      percentage >= 80
        ? "Ready for the next gate."
        : rubric?.recoveryPath ??
          `Repeat ${gate.gateLabel}: use the source snippet, correct missing evidence, and address ${uniqueLeakCodes.join(", ")}.`,
  };
}

function runSelfTest() {
  for (const gate of nated5Data.gates) {
    const pass = markNated5GateSubmission({
      gateId: gate.id,
      evidence: gate.evidence,
      progressionConfirmed: true,
      scenarioResponse:
        "Emerging technology ICT human ethical communication scenario impact benefit correction note.",
      explanation:
        "The learner explains the concept in plain language and links the correct term to the scenario clue before moving on.",
    });
    if (pass.percentage !== 100 || pass.leakCodes.length !== 0) {
      throw new Error(`Expected complete evidence submission to score 100% for ${gate.id}.`);
    }
  }

  const firstGate = nated5Data.gates[0];
  const pass = markNated5GateSubmission({
    gateId: firstGate.id,
    evidence: firstGate.evidence,
    progressionConfirmed: true,
    scenarioResponse:
      "Emerging technology ICT human ethical communication scenario impact benefit correction note.",
    explanation:
      "The learner explains the concept in plain language and links the correct term to the scenario clue before moving on.",
  });
  if (pass.percentage !== 100 || pass.leakCodes.length !== 0) {
    throw new Error("Expected complete evidence submission to score 100% with no leak codes.");
  }

  const fail = markNated5GateSubmission({
    gateId: firstGate.id,
    evidence: [],
    progressionConfirmed: false,
    explanation: "Too short.",
  });
  if (fail.percentage >= 80 || !fail.leakCodes.includes(firstGate.leakCode)) {
    throw new Error("Expected incomplete evidence submission to fail and include the gate leak code.");
  }
  if (!fail.readinessBand || !fail.leakCounts || !Array.isArray(fail.recommendedFocus)) {
    throw new Error("Expected Nated_5 marking to return readiness band, leak counts, and focus routing.");
  }

  const topic5Fail = markNated5GateSubmission({
    gateId: "topic5-emerging-tech",
    evidence: [],
    progressionConfirmed: true,
    explanation:
      "The learner writes a long generic paragraph but avoids the required scenario wording and source clue.",
  });
  if (
    topic5Fail.percentage >= 80 ||
    !topic5Fail.missingScenarioTerms.includes("emerging technology") ||
    !topic5Fail.misconceptionFeedback.length
  ) {
    throw new Error("Expected Topic 5 marking to expose scenario-specific misconception feedback.");
  }

  const topic4Mastery = markNated5GateSubmission({
    gateId: "topic4-mastery",
    evidence: ["150-mark mastery script"],
    progressionConfirmed: false,
    explanation: "Needs more work.",
  });
  if (
    topic4Mastery.percentage >= 80 ||
    !topic4Mastery.leakCodes.includes("TIME_DISCIPLINE")
  ) {
    throw new Error("Expected Topic 4 mastery partial submission to produce a learning path.");
  }

  console.log(`Nated_5 marking and leak self-test passed for ${nated5Data.gates.length} gates.`);
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
}
