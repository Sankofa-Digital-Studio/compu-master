import nated5Data from "../src/data/nated5GateSnippets.json" with { type: "json" };

const requiredEvidenceScore = 10;
const progressionScore = 10;
const explanationScore = 10;

export function markNated5GateSubmission(submission) {
  const gate = nated5Data.gates.find((item) => item.id === submission.gateId);
  if (!gate) {
    throw new Error(`Unknown Nated_5 gate: ${submission.gateId}`);
  }

  const submittedEvidence = new Set(submission.evidence ?? []);
  const missingEvidence = gate.evidence.filter((item) => !submittedEvidence.has(item));
  const evidenceMarks =
    Math.max(0, gate.evidence.length - missingEvidence.length) * requiredEvidenceScore;
  const progressionMarks = submission.progressionConfirmed ? progressionScore : 0;
  const explanationMarks = (submission.explanation ?? "").trim().length >= 60 ? explanationScore : 0;
  const total = evidenceMarks + progressionMarks + explanationMarks;
  const possible = gate.evidence.length * requiredEvidenceScore + progressionScore + explanationScore;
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

  return {
    gateId: gate.id,
    total,
    possible,
    percentage,
    missingEvidence,
    leakCodes: Array.from(new Set(leakCodes)),
    nextPath:
      percentage >= 80
        ? "Ready for the next gate."
        : `Repeat ${gate.gateLabel}: use the source snippet, correct missing evidence, and address ${Array.from(
            new Set(leakCodes)
          ).join(", ")}.`,
  };
}

function runSelfTest() {
  const firstGate = nated5Data.gates[0];
  const pass = markNated5GateSubmission({
    gateId: firstGate.id,
    evidence: firstGate.evidence,
    progressionConfirmed: true,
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

  console.log("Nated_5 marking and leak self-test passed.");
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
}
