#!/usr/bin/env node

const answerKey = [
  {
    id: "g1b2q1",
    correctIndex: 0,
    marks: 5,
    leak: "THEORY_RECALL",
    focus: "Server provides shared data, services, storage, or controlled access.",
  },
  {
    id: "g1b2q2",
    correctIndex: 1,
    marks: 5,
    leak: "THEORY_RECALL",
    focus: "Client or workstation requests and uses network services.",
  },
  {
    id: "g1b2q3",
    correctIndex: 0,
    marks: 5,
    leak: "INSTRUCTION_CONTROL",
    focus: "Switch connects wired devices inside one local network.",
  },
  {
    id: "g1b2q4",
    correctIndex: 0,
    marks: 5,
    leak: "INSTRUCTION_CONTROL",
    focus: "Router forwards traffic between networks.",
  },
  {
    id: "g1b2q5",
    correctIndex: 0,
    marks: 5,
    leak: "THEORY_RECALL",
    focus: "Wireless access point lets wireless devices join the local network.",
  },
  {
    id: "g1b2q6",
    correctIndex: 0,
    marks: 5,
    leak: "INSTRUCTION_CONTROL",
    focus: "Exam answer must include component plus role-clue justification.",
  },
  {
    id: "g1b2q7",
    correctIndex: 0,
    marks: 5,
    leak: "TIME_DISCIPLINE",
    focus: "Switch/router decisions depend on inside-network versus between-network wording.",
  },
];

const learningPaths = {
  THEORY_RECALL: [
    "Rebuild the one-job-per-component map for server, client, switch, router, access point, and modem.",
    "Complete six oral retrieval prompts using one role clue for each component.",
    "Retry only the role recall items after the lecturer checks the map.",
  ],
  INSTRUCTION_CONTROL: [
    "Highlight the role clue before choosing an option.",
    "Use the sentence frame: It is a ___ because it ___ in the network.",
    "Complete three mixed scenarios where device names are distractors.",
  ],
  TIME_DISCIPLINE: [
    "Use the 20-second read-role-check routine before answering.",
    "Say whether the clue is inside one network or between networks before selecting an option.",
    "Retry under a shorter timer only after the inside/between distinction is stable.",
  ],
};

function scoreTopic2Section1B(answers) {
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
    assessmentId: "gate-01b2",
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
    'id: "gate-01b2"',
    'examScopeLabel: "Topic 2 Section 1B"',
    'requiresCompletionOf: ["gate-01b"]',
    '...getAssessmentResourcePlan("gate-01b2")',
    'extractedEvidenceIds: getAssessmentEvidencePlan("gate-01b2")',
    'requiresCompletionOf: ["gate-01b2"]',
  ];

  for (const token of requiredTokens) {
    if (!text.includes(token)) {
      failures.push(`missing gate-01b2 implementation token: ${token}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(failures.join("\n"));
  }

  return {
    ok: true,
    assessmentId: "gate-01b2",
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
    console.log(JSON.stringify(scoreTopic2Section1B(answers), null, 2));
    return;
  }

  if (mode === "--sample-score") {
    console.log(
      JSON.stringify(
        scoreTopic2Section1B({
          g1b2q1: 0,
          g1b2q2: 0,
          g1b2q3: 1,
        }),
        null,
        2
      )
    );
    return;
  }

  console.log(
    [
      "Topic 2 Section 1B marking and leak identifier",
      "Usage:",
      "  node scripts/topic2-s1b-marking-and-leaks.mjs --self-test",
      "  node scripts/topic2-s1b-marking-and-leaks.mjs --sample-score",
      "  node scripts/topic2-s1b-marking-and-leaks.mjs --score '{\"g1b2q1\":0}'",
    ].join("\n")
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
