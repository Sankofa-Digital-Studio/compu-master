#!/usr/bin/env node

const answerKey = [
  {
    id: "g1bq1",
    correctIndex: 0,
    marks: 4,
    leak: "THEORY_RECALL",
    focus: "LAN from one local lab, room, office, building, or campus-sized area.",
  },
  {
    id: "g1bq2",
    correctIndex: 1,
    marks: 4,
    leak: "INSTRUCTION_CONTROL",
    focus: "MAN from one town, city, municipality, or metropolitan area.",
  },
  {
    id: "g1bq3",
    correctIndex: 2,
    marks: 4,
    leak: "THEORY_RECALL",
    focus: "WAN from branches across provinces, countries, or very wide distance.",
  },
  {
    id: "g1bq4",
    correctIndex: 1,
    marks: 6,
    leak: "INSTRUCTION_CONTROL",
    focus: "Exam answer must include network type plus coverage-clue justification.",
  },
  {
    id: "g1bq5",
    correctIndex: 2,
    marks: 4,
    leak: "THEORY_RECALL",
    focus: "Internet is treated as global WAN context in this section.",
  },
  {
    id: "g1bq6",
    correctIndex: 0,
    marks: 4,
    leak: "INSTRUCTION_CONTROL",
    focus: "Single-building clues normally classify as LAN.",
  },
  {
    id: "g1bq7",
    correctIndex: 1,
    marks: 4,
    leak: "TIME_DISCIPLINE",
    focus: "Read coverage-area words before selecting the answer.",
  },
];

const learningPaths = {
  THEORY_RECALL: [
    "Rebuild the LAN/MAN/WAN definition map without notes.",
    "Complete five oral retrieval prompts using one example for each network type.",
    "Retry only the recall items after the lecturer checks the definitions.",
  ],
  INSTRUCTION_CONTROL: [
    "Highlight the coverage clue before choosing an option.",
    "Use the sentence frame: It is a ___ because the scenario covers ___.",
    "Complete three mixed scenarios where the number of computers is a distractor.",
  ],
  TIME_DISCIPLINE: [
    "Use the 20-second read-plan-check routine before answering.",
    "Say the coverage clue out loud before selecting an option.",
    "Retry under a shorter timer only after the clue-first habit is visible.",
  ],
};

function scoreTopic2Section1A(answers) {
  const leakCounts = {};
  let rawScore = 0;

  for (const item of answerKey) {
    if (answers[item.id] === item.correctIndex) {
      rawScore += item.marks;
    } else {
      leakCounts[item.leak] = (leakCounts[item.leak] ?? 0) + 1;
    }
  }

  const total = answerKey.reduce((sum, item) => sum + item.marks, 0);
  const percent = total > 0 ? Math.round((rawScore / total) * 100) : 0;
  const dominantLeaks = Object.entries(leakCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([leak]) => leak);

  return {
    assessmentId: "gate-01b",
    rawScore,
    total,
    percent,
    readinessBand:
      percent >= 80
        ? "exam_ready"
        : percent >= 65
          ? "developing"
          : percent >= 50
            ? "unstable"
            : "critical",
    leakCounts,
    recommendedFocus: dominantLeaks.slice(0, 3),
    customLearningPaths: dominantLeaks.slice(0, 3).map((leak) => ({
      leak,
      path: learningPaths[leak] ?? ["Lecturer must assign a targeted recovery path."],
    })),
  };
}

async function runContractCheck() {
  const fs = await import("node:fs/promises");
  const text = await fs.readFile("src/lib/n5Intervention.ts", "utf8");
  const failures = [];

  for (const item of answerKey) {
    if (!text.includes(`id: "${item.id}"`)) {
      failures.push(`missing question ${item.id}`);
    }
    if (!text.includes(`leak: "${item.leak}"`)) {
      failures.push(`missing leak ${item.leak} for ${item.id}`);
    }
  }

  const requiredTokens = [
    'id: "gate-01b"',
    "questions: [",
    'examScopeLabel: "Topic 2 Section 1A"',
    '...getAssessmentResourcePlan("gate-01b")',
    "extractedEvidenceIds: getAssessmentEvidencePlan(\"gate-01b\")",
  ];

  for (const token of requiredTokens) {
    if (!text.includes(token)) {
      failures.push(`missing gate-01b implementation token: ${token}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(failures.join("\n"));
  }

  return {
    ok: true,
    assessmentId: "gate-01b",
    questionCount: answerKey.length,
    totalMarks: answerKey.reduce((sum, item) => sum + item.marks, 0),
  };
}

async function main() {
  const [, , mode, payload] = process.argv;

  if (mode === "--self-test") {
    console.log(JSON.stringify(await runContractCheck(), null, 2));
    return;
  }

  if (mode === "--score") {
    const answers = payload ? JSON.parse(payload) : {};
    console.log(JSON.stringify(scoreTopic2Section1A(answers), null, 2));
    return;
  }

  if (mode === "--sample-score") {
    console.log(
      JSON.stringify(
        scoreTopic2Section1A({
          g1bq1: 0,
          g1bq2: 0,
          g1bq3: 2,
        }),
        null,
        2
      )
    );
    return;
  }

  console.log(
    [
      "Topic 2 Section 1A marking and leak identifier",
      "Usage:",
      "  node scripts/topic2-s1a-marking-and-leaks.mjs --self-test",
      "  node scripts/topic2-s1a-marking-and-leaks.mjs --sample-score",
      "  node scripts/topic2-s1a-marking-and-leaks.mjs --score '{\"g1bq1\":0}'",
    ].join("\n")
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
