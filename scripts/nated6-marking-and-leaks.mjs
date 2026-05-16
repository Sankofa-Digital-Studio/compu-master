import nated6Data from "../src/data/nated6GateSnippets.json" with { type: "json" };

const evidenceScore = 10;
const progressionScore = 10;
const explanationScore = 10;
const excellenceScore = 10;
const moduleConceptScore = 20;

const moduleRubrics = {
  "n6-module2-source": {
    leakCode: "EXCEL_FUNCTIONS",
    requiredTerms: ["formula", "function", "workbook", "output"],
    recoveryPath:
      "Repeat Module 2 formula recovery: choose the function family, prove workbook evidence, and check the output before release.",
  },
  "n6-module3-answer-engine": {
    leakCode: "THEORY_EXPLANATION",
    requiredTerms: ["term", "scenario", "consequence", "information system"],
    recoveryPath:
      "Repeat Module 3 answer building: define the term, apply it to the scenario, and state the consequence in examiner language.",
  },
  "n6-module4-command-sim": {
    leakCode: "INSTRUCTION_CONTROL",
    requiredTerms: ["command", "system software", "safe output", "consequence"],
    recoveryPath:
      "Repeat Module 4 command simulation: name the command, predict the safe output, and explain the system software consequence.",
  },
  "n6-module5-security": {
    leakCode: "COMMUNICATION_THEORY",
    requiredTerms: ["risk", "prevention", "technical wording", "scenario"],
    recoveryPath:
      "Repeat Module 5 security control: identify the risk, name the prevention action, and use precise technical wording.",
  },
};

function normalizeText(value) {
  return String(value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

function getCombinedResponse(submission) {
  return normalizeText(
    [
      submission.moduleResponse,
      submission.explanation,
      submission.excellenceReflection,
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

export function markNated6GateSubmission(submission) {
  const gate = nated6Data.gates.find((item) => item.id === submission.gateId);
  if (!gate) {
    throw new Error(`Unknown Nated_6 gate: ${submission.gateId}`);
  }
  const rubric = moduleRubrics[gate.id];

  const submittedEvidence = new Set(submission.evidence ?? []);
  const missingEvidence = gate.evidence.filter((item) => !submittedEvidence.has(item));
  const evidenceMarks = Math.max(0, gate.evidence.length - missingEvidence.length) * evidenceScore;
  const progressionMarks = submission.progressionConfirmed ? progressionScore : 0;
  const explanationMarks = (submission.explanation ?? "").trim().length >= 80 ? explanationScore : 0;
  const excellenceMarks = (submission.excellenceReflection ?? "").trim().length >= 60 ? excellenceScore : 0;
  const combinedResponse = getCombinedResponse(submission);
  const missingModuleTerms = (rubric?.requiredTerms ?? []).filter(
    (term) => !combinedResponse.includes(term)
  );
  const moduleConceptMarks = rubric
    ? Math.round(
        ((rubric.requiredTerms.length - missingModuleTerms.length) / rubric.requiredTerms.length) *
          moduleConceptScore
      )
    : 0;
  const total =
    evidenceMarks + progressionMarks + explanationMarks + excellenceMarks + moduleConceptMarks;
  const possible =
    gate.evidence.length * evidenceScore +
    progressionScore +
    explanationScore +
    excellenceScore +
    (rubric ? moduleConceptScore : 0);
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
  if (missingModuleTerms.length) {
    leakCodes.push(rubric?.leakCode ?? gate.leakCode);
  }
  const uniqueLeakCodes = Array.from(new Set(leakCodes));

  return {
    gateId: gate.id,
    total,
    possible,
    percentage,
    readinessBand: buildReadinessBand(percentage),
    missingEvidence,
    missingModuleTerms,
    leakCodes: uniqueLeakCodes,
    leakCounts: buildLeakCounts(leakCodes),
    recommendedFocus: uniqueLeakCodes.slice(0, 3),
    misconceptionFeedback:
      missingModuleTerms.length > 0
        ? [
            `Missing module language: ${missingModuleTerms.join(", ")}.`,
            "Rewrite the response with the source clue, scenario consequence, and evidence check before release.",
          ]
        : [],
    nextPath:
      percentage >= 80
        ? "Ready for the next N6 source-led gate."
        : rubric?.recoveryPath ??
          `Repeat ${gate.gateLabel}: correct missing evidence and address ${uniqueLeakCodes.join(", ")}.`,
  };
}

function runSelfTest() {
  for (const gate of nated6Data.gates) {
    const pass = markNated6GateSubmission({
      gateId: gate.id,
      evidence: gate.evidence,
      progressionConfirmed: true,
      moduleResponse:
        "Formula function workbook output term scenario consequence information system command system software safe output risk prevention technical wording.",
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
  if (!fail.missingModuleTerms?.includes("formula")) {
    throw new Error("Expected incomplete Nated_6 Module 2 submission to expose missing module terms.");
  }
  if (!fail.readinessBand || !fail.leakCounts || !Array.isArray(fail.recommendedFocus)) {
    throw new Error("Expected Nated_6 marking to return readiness band, leak counts, and focus routing.");
  }
  if (!fail.misconceptionFeedback.length) {
    throw new Error("Expected Nated_6 marking to return misconception feedback for missing module language.");
  }

  console.log(`Nated_6 marking and leak self-test passed for ${nated6Data.gates.length} gates.`);
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
}
