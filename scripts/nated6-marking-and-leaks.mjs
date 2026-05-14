import nated6Data from "../src/data/nated6GateSnippets.json" with { type: "json" };

const evidenceScore = 10;
const progressionScore = 10;
const explanationScore = 10;
const excellenceScore = 10;

export function markNated6GateSubmission(submission) {
  const gate = nated6Data.gates.find((item) => item.id === submission.gateId);
  if (!gate) {
    throw new Error(`Unknown Nated_6 gate: ${submission.gateId}`);
  }

  const submittedEvidence = new Set(submission.evidence ?? []);
  const missingEvidence = gate.evidence.filter((item) => !submittedEvidence.has(item));
  const evidenceMarks = Math.max(0, gate.evidence.length - missingEvidence.length) * evidenceScore;
  const progressionMarks = submission.progressionConfirmed ? progressionScore : 0;
  const explanationMarks = (submission.explanation ?? "").trim().length >= 80 ? explanationScore : 0;
  const excellenceMarks = (submission.excellenceReflection ?? "").trim().length >= 60 ? excellenceScore : 0;
  const total = evidenceMarks + progressionMarks + explanationMarks + excellenceMarks;
  const possible = gate.evidence.length * evidenceScore + progressionScore + explanationScore + excellenceScore;
  const percentage = Math.round((total / possible) * 100);

  const leakCodes = [];
  if (missingEvidence.length) {
    leakCodes.push(gate.leakCode);
  }
  if (!submission.progressionConfirmed) {
    leakCodes.push("TIME_DISCIPLINE");
  }
  if (explanationMarks === 0) {
    leakCodes.push("THEORY_EXPLANATION");
  }
  if (excellenceMarks === 0) {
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
        ? "Ready for the next N6 source-led gate."
        : `Repeat ${gate.gateLabel}: correct missing evidence and address ${Array.from(new Set(leakCodes)).join(", ")}.`,
  };
}

function runSelfTest() {
  for (const gate of nated6Data.gates) {
    const pass = markNated6GateSubmission({
      gateId: gate.id,
      evidence: gate.evidence,
      progressionConfirmed: true,
      explanation:
        "The learner explains the scenario in examiner language and links the chosen method to the source pack requirement before moving on.",
      excellenceReflection:
        "The learner goes beyond recall by checking evidence, explaining consequences, and routing the leak into a custom recovery path.",
    });
    if (pass.percentage !== 100 || pass.leakCodes.length !== 0) {
      throw new Error(`Expected complete Nated_6 submission to score 100% for ${gate.id}.`);
    }
  }

  const firstGate = nated6Data.gates[0];
  const fail = markNated6GateSubmission({
    gateId: firstGate.id,
    evidence: [],
    progressionConfirmed: false,
    explanation: "Too short.",
    excellenceReflection: "",
  });
  if (fail.percentage >= 80 || !fail.leakCodes.includes(firstGate.leakCode)) {
    throw new Error("Expected incomplete Nated_6 submission to fail and include the gate leak code.");
  }

  console.log(`Nated_6 marking and leak self-test passed for ${nated6Data.gates.length} gates.`);
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
}
