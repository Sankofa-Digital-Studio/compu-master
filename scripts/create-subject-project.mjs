#!/usr/bin/env node

import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const DEFAULT_ROOT = "subjects";

const streamDefaults = {
  ebm6: {
    title: "Entrepreneurship and Business Management N6",
    code: "ebm6",
    emphasis: [
      "case-study reading",
      "business decision quality",
      "consequence language",
      "command-word interpretation",
      "mark-worthy business justification",
    ],
    leaks: [
      "COMMAND_WORD_MISMATCH",
      "THIN_JUSTIFICATION",
      "NO_BUSINESS_CONSEQUENCE",
      "UNSUPPORTED_CLAIM",
      "CASE_STUDY_MISREAD",
    ],
    boardNote: "N6 vocational stream. Do not add IEB-specific logic.",
  },
  fan4: {
    title: "Financial Accounting N4",
    code: "fan4",
    emphasis: [
      "layout discipline",
      "ledger process",
      "working notes",
      "calculation trails",
      "format marks",
      "step-by-step marking",
    ],
    leaks: [
      "LAYOUT_DISCIPLINE",
      "WORKING_NOTE_GAP",
      "LEDGER_PROCESS",
      "CALCULATION_ACCURACY",
      "FORMAT_MARK_LOSS",
    ],
    boardNote: "N4 vocational stream. Do not add IEB-specific logic.",
  },
  nscmath12: {
    title: "NSC Mathematics Grade 12",
    code: "nscmath12",
    emphasis: [
      "CAPS-aware progression",
      "IEB-aware branch where required",
      "method marks",
      "accuracy marks",
      "communication marks",
      "misconception diagnosis",
    ],
    leaks: [
      "METHOD_MARK_LOSS",
      "ALGEBRAIC_REASONING",
      "DIAGRAM_INTERPRETATION",
      "CALCULATOR_DEPENDENCE",
      "IEB_WORDING_MISMATCH",
    ],
    boardNote: "NSC stream. IEB means Independent Examination Board and applies only where required.",
  },
};

function printHelp() {
  console.log(`Create a subject intervention project scaffold

Usage:
  node scripts/create-subject-project.mjs --subject ebm6
  node scripts/create-subject-project.mjs --subject fan4 --root docs/subject-packs
  node scripts/create-subject-project.mjs --subject nscmath12 --name "NSC Mathematics Grade 12"
  node scripts/create-subject-project.mjs --help

Built-in subjects:
  ebm6       Entrepreneurship and Business Management N6
  fan4       Financial Accounting N4
  nscmath12  NSC Mathematics Grade 12, including IEB where required

Options:
  --subject <code>  Subject code. Required unless --name is supplied.
  --name <name>     Custom subject name.
  --root <path>     Output root. Defaults to ${DEFAULT_ROOT}
  --force           Overwrite existing generated files.
  --help            Show this help

Generated files:
  learner-hub.html
  lecturer-guide.md
  manifest.md
  critic-loop.md
  marking-and-leaks.mjs
  integration-checklist.md
`);
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function parseArgs(argv) {
  const args = {
    subject: "",
    name: "",
    root: DEFAULT_ROOT,
    force: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else if (arg === "--force") {
      args.force = true;
    } else if (arg === "--subject") {
      args.subject = argv[index + 1] ?? "";
      index += 1;
    } else if (arg.startsWith("--subject=")) {
      args.subject = arg.slice("--subject=".length);
    } else if (arg === "--name") {
      args.name = argv[index + 1] ?? "";
      index += 1;
    } else if (arg.startsWith("--name=")) {
      args.name = arg.slice("--name=".length);
    } else if (arg === "--root") {
      args.root = argv[index + 1] ?? DEFAULT_ROOT;
      index += 1;
    } else if (arg.startsWith("--root=")) {
      args.root = arg.slice("--root=".length);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return args;
}

function resolveSubject(args) {
  const key = args.subject.toLowerCase();
  const defaults = streamDefaults[key];
  if (defaults) return defaults;

  if (args.name) {
    return {
      title: args.name,
      code: key || slugify(args.name),
      emphasis: [
        "source-led learning",
        "examiner-thinking",
        "CBT-framed recovery",
        "mark-worthy answer construction",
      ],
      leaks: [
        "COMMAND_WORD_MISMATCH",
        "ANSWER_FRAMING",
        "METHOD_COMMUNICATION",
        "UNSUPPORTED_CLAIM",
      ],
      boardNote: "Custom stream. Add exam-board details only after source alignment.",
    };
  }

  throw new Error("Provide --subject ebm6, --subject fan4, --subject nscmath12, or --name for a custom subject.");
}

function handoffBlock(subject) {
  return `## ChatGPT/Codex Handoff Block

Agent required: ChatGPT
Reason: Generate low-cost first-pass learning artifacts before Codex integration.
Context to provide:
- Subject: ${subject.title}
- Source files or repo paths: <add syllabus, textbook, past paper, memo, or uploaded source folder>
- Target outputs: learner HTML, lecturer guide, manifest, critic-loop audit, marking/leak map
- Constraints: CBT framing, ELIM 15 -> ELIM 18 -> Level 4 -> Level 5 progression, examiner-thinking module, source alignment
- Acceptance criteria: every claim source-aligned or marked as an assumption; weak vs mark-worthy examples included
Expected return:
- Files created or changed:
- Summary:
- Verification evidence:
- Risks or missing inputs:
Reasoning level: high because curriculum mapping and examiner-thinking require judgment.
Credit-saving purpose: ChatGPT drafts content-heavy artifacts before Codex spends implementation tokens.
`;
}

function learnerHtml(subject) {
  const emphasis = subject.emphasis.map((item) => `<li>${item}</li>`).join("\n              ");
  const leaks = subject.leaks.map((item) => `<li>${item.replaceAll("_", " ")}</li>`).join("\n              ");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${subject.title} Learner Hub</title>
    <style>
      body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #17202a; line-height: 1.55; }
      header { background: #10231f; color: #fff; padding: 28px 16px; }
      main { width: min(980px, calc(100% - 28px)); margin: 0 auto; padding: 24px 0 44px; }
      h1 { margin: 0 0 8px; font-size: clamp(2rem, 7vw, 3.5rem); line-height: 1.1; }
      h2 { margin-top: 28px; color: #12352f; }
      .panel { border: 1px solid #d9e2ea; border-radius: 8px; padding: 16px; margin: 14px 0; background: #f6f8fb; }
      .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
    </style>
  </head>
  <body>
    <header>
      <main>
        <h1>${subject.title}</h1>
        <p>${subject.boardNote}</p>
      </main>
    </header>
    <main>
      <section class="panel">
        <h2>Progression Path</h2>
        <ol>
          <li>ELIM 15: identify the current leak and complete a short correction task.</li>
          <li>ELIM 18: repeat the method under slightly higher pressure.</li>
          <li>Level 4: answer with examiner-visible method and evidence.</li>
          <li>Level 5: produce a mark-worthy answer without prompts.</li>
        </ol>
      </section>
      <section class="grid">
        <div class="panel">
          <h2>Learning Emphasis</h2>
          <ul>
              ${emphasis}
          </ul>
        </div>
        <div class="panel">
          <h2>Leak Watchlist</h2>
          <ul>
              ${leaks}
          </ul>
        </div>
      </section>
      <section class="panel">
        <h2>Examiner Thinking and Mark-Worthy Answers</h2>
        <p>Before answering, identify the command word, the mark allocation, the evidence required, and the layout or reasoning that will make the answer mark-worthy.</p>
      </section>
      <section class="panel">
        <h2>CBT Recovery Rule</h2>
        <p>The mark identifies a leak, not learner worth. Name the leak, correct one method step, check evidence, and retry the smallest useful task.</p>
      </section>
    </main>
  </body>
</html>
`;
}

function lecturerGuide(subject) {
  return `# ${subject.title} Lecturer Guide

${handoffBlock(subject)}

## Teaching Purpose

This guide helps the lecturer teach the subject from the student's current leak pattern toward a mark-worthy answer. The explanation must be simple enough for learners who know close to nothing.

## Conceptual Script

1. Start with the learner's current answer and identify the mark-loss leak.
2. Explain the concept in plain language before using technical terminology.
3. Show what the examiner is looking for.
4. Compare a weak answer with a mark-worthy answer.
5. Route the learner to the shortest recovery task that fixes the dominant leak.

## Why This Matters

Students often lose marks because they do not show the examiner enough method, evidence, layout discipline, or justification. The lecturer must make the invisible marking rule visible.

## Examiner Thinking Module

- Marks are earned through visible evidence.
- Command words decide answer shape.
- A strong answer connects the concept, method, and mark allocation.
- A weak answer may contain knowledge but fail to show it in examiner language.

## Subject Emphasis

${subject.emphasis.map((item) => `- ${item}`).join("\n")}

## Marking Map

| Leak | Lecturer Action | Student Recovery |
| --- | --- | --- |
${subject.leaks.map((leak) => `| ${leak} | Explain why this leak loses marks. | Assign one targeted recovery task and one retry. |`).join("\n")}
`;
}

function manifest(subject) {
  return `# ${subject.title} Manifest And Audit

${handoffBlock(subject)}

## Source Alignment

| Source | Status | Notes |
| --- | --- | --- |
| Syllabus or curriculum document | pending | Add path before promotion |
| Past paper or assessment | pending | Add path before promotion |
| Memo or rubric | pending | Add path before promotion |
| Lecturer notes | pending | Add path before promotion |

## Artifact Inventory

| Artifact | Status | Purpose |
| --- | --- | --- |
| learner-hub.html | draft | Student-facing path |
| lecturer-guide.md | draft | Lecturer teaching script |
| critic-loop.md | draft | Three-pass audit |
| marking-and-leaks.mjs | draft | Automated marking and recovery routing |
| integration-checklist.md | draft | Codex wiring checklist |

## Progression Rule

All student-facing work must follow ELIM 15 -> ELIM 18 -> Level 4 -> Level 5. IEB applies only for NSC Mathematics Grade 12 where required.
`;
}

function criticLoop(subject) {
  return `# ${subject.title} Critic Loop

## Pass 1: Structure

Weaknesses found:
- Source files are not yet attached.
- The lecturer guide is still a scaffold.

Fixes required:
- Add source paths and source-alignment evidence.
- Replace placeholder examples with subject-specific weak and mark-worthy answers.

## Pass 2: Teaching And Marking

Compare to Pass 1:
- Structure exists, but teaching quality depends on source-specific examples.

Weaknesses found:
- Mark allocation still needs memo or rubric evidence.
- Leak thresholds must be calibrated to real assessment items.

Fixes required:
- Add mark-worthy examples and lecturer explanation for each leak.

## Pass 3: Integration And Risk

Compare to Pass 2:
- Teaching intent is clear, but Codex should not integrate live gates until source evidence is complete.

Final risks:
- Do not promote to live application flow without manifest evidence.
- Do not deploy without marking self-test and build verification.
`;
}

function markingScript(subject) {
  const leaks = JSON.stringify(subject.leaks, null, 2);

  return `#!/usr/bin/env node

const leakCodes = ${leaks};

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
    subject: ${JSON.stringify(subject.title)},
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

  console.log("${subject.title} marking and leak self-test passed.");
}

if (process.argv.includes("--self-test")) {
  selfTest();
} else if (process.argv.includes("--sample-score")) {
  console.log(JSON.stringify(scoreSubmission({}), null, 2));
} else {
  console.log("Usage: node marking-and-leaks.mjs --self-test");
}

export { scoreSubmission };
`;
}

function integrationChecklist(subject) {
  return `# ${subject.title} Integration Checklist

${handoffBlock(subject)}

## Codex Integration Steps

- Inspect current repo state before editing.
- Confirm source files and manifest rows exist.
- Keep shared engine separate from subject-specific content.
- Wire learner hub, lecturer guide, manifest, critic-loop, and marking script.
- Add contract tests before promotion into a live student flow.
- Run focused checks first, then lint/type/build.
- Deploy preview only after verification; deploy production only when requested.

## Acceptance Criteria

- Student path includes CBT framing and ELIM 15 -> ELIM 18 -> Level 4 -> Level 5 progression.
- Lecturer guide explains the concept simply and includes a full script.
- Examiner-thinking module shows weak vs mark-worthy answer behaviour.
- Marking script returns percentage, readiness band, leak codes, leak counts, and recovery paths.
- Manifest lists source evidence or explicit assumptions.
`;
}

async function writeScaffoldFile(filePath, content, force) {
  if (existsSync(filePath) && !force) {
    return { filePath, written: false, reason: "exists" };
  }

  await writeFile(filePath, content, "utf8");
  return { filePath, written: true };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const subject = resolveSubject(args);
  const folder = path.join(args.root, slugify(subject.code || subject.title));
  await mkdir(folder, { recursive: true });

  const files = [
    ["learner-hub.html", learnerHtml(subject)],
    ["lecturer-guide.md", lecturerGuide(subject)],
    ["manifest.md", manifest(subject)],
    ["critic-loop.md", criticLoop(subject)],
    ["marking-and-leaks.mjs", markingScript(subject)],
    ["integration-checklist.md", integrationChecklist(subject)],
  ];

  const results = [];
  for (const [filename, content] of files) {
    results.push(await writeScaffoldFile(path.join(folder, filename), content, args.force));
  }

  console.log(`Subject scaffold: ${subject.title}`);
  console.log(`Output folder: ${folder}`);
  for (const result of results) {
    console.log(`- ${result.written ? "created" : "skipped"} ${result.filePath}${result.reason ? ` (${result.reason})` : ""}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
