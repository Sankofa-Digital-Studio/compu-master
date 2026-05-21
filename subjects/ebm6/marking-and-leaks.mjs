#!/usr/bin/env node

const leakCodes = [
  "COMMAND_WORD_MISMATCH",
  "THIN_JUSTIFICATION",
  "NO_BUSINESS_CONSEQUENCE",
  "UNSUPPORTED_CLAIM",
  "CASE_STUDY_MISREAD"
];

function scoreSubmission(input = {}) {
  const evidence = typeof input.evidence === "string" ? input.evidence.toLowerCase() : "";
  const commandWord = typeof input.commandWord === "string" ? input.commandWord.toLowerCase() : "";
  const method = typeof input.method === "string" ? input.method.toLowerCase() : "";
  const justification = typeof input.justification === "string" ? input.justification.toLowerCase() : "";

  const triggered = [];
  if (!commandWord || commandWord.length < 4) triggered.push(leakCodes[0]);
  if (!justification || justification.length < 20) triggered.push(leakCodes[1] ?? "ANSWER_FRAMING");
  if (!method || method.length < 15) triggered.push(leakCodes[2] ?? "METHOD_COMMUNICATION");
  if (!evidence || evidence.length < 20) triggered.push(leakCodes[3] ?? "UNSUPPORTED_CLAIM");

  const uniqueLeaks = Array.from(new Set(triggered));
  const percentage = Math.max(0, 100 - uniqueLeaks.length * 20);
  const readinessBand = percentage >= 80 ? "strong" : percentage >= 60 ? "developing" : "recovery";

  return {
    subject: "Entrepreneurship and Business Management N6",
    percentage,
    readinessBand,
    leakCodes: uniqueLeaks,
    leakCounts: Object.fromEntries(uniqueLeaks.map((leak) => [leak, triggered.filter((item) => item === leak).length])),
    recommendedFocus: uniqueLeaks.slice(0, 3),
    customLearningPaths: uniqueLeaks.slice(0, 3).map((leak) => ({
      leak,
      path: [
        "Read the examiner-thinking note for this leak.",
        "Rewrite the weak answer into mark-worthy form.",
        "Retry one ELIM task before progressing."
      ],
    })),
  };
}

function selfTest() {
  const pass = scoreSubmission({
    commandWord: "explain",
    method: "I show the method clearly and connect each step to the mark allocation.",
    justification: "The answer earns marks because it uses examiner language and gives enough evidence.",
    evidence: "The response includes a clear source-aligned point, method, and final answer.",
  });

  if (pass.readinessBand !== "strong" || pass.leakCodes.length !== 0) {
    throw new Error("Expected complete submission to be strong with no leaks.");
  }

  const fail = scoreSubmission({});
  if (fail.readinessBand !== "recovery" || fail.leakCodes.length === 0) {
    throw new Error("Expected incomplete submission to trigger recovery leaks.");
  }

  console.log("Entrepreneurship and Business Management N6 marking and leak self-test passed.");
}

if (process.argv.includes("--self-test")) {
  selfTest();
} else if (process.argv.includes("--sample-score")) {
  console.log(JSON.stringify(scoreSubmission({}), null, 2));
} else {
  console.log("Usage: node marking-and-leaks.mjs --self-test");
}

export { scoreSubmission };
