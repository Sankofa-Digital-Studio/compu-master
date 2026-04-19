import type { LeakCode, SubjectCode } from "@/lib/interventionAttempt";
import type { InterventionAssessment } from "@/lib/n5Intervention";

export type RemediationAnswerPoint = {
  label: string;
  keywords: string[];
};

export type RemediationPracticeQuestion = {
  id: string;
  subjectCode: SubjectCode;
  leak: LeakCode;
  topic: string;
  text: string;
  answerPoints: RemediationAnswerPoint[];
  explanation: string;
  extractedEvidenceIds?: string[];
};

export type RemediationEvaluation = {
  earnedPoints: number;
  totalPoints: number;
  percent: number;
  verdict: "strong" | "partial" | "weak";
  matchedPoints: string[];
  missedPoints: string[];
};

function normalizeTextForMatch(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9$ ]+/g, " ").replace(/\s+/g, " ").trim();
}

function stemToken(value: string) {
  return value.replace(/(ing|ed|es|s)$/i, "");
}

function buildTokenSet(value: string) {
  const normalized = normalizeTextForMatch(value);
  const tokens = normalized.split(" ").filter(Boolean);
  const stems = tokens.map((token) => stemToken(token)).filter(Boolean);
  return new Set([...tokens, ...stems]);
}

function keywordAliasVariants(keyword: string) {
  const normalized = normalizeTextForMatch(keyword);
  const aliases: Record<string, string[]> = {
    "table of contents": ["toc", "table contents"],
    "real-time": ["realtime", "real time", "live"],
    "one-word": ["one word", "single word"],
    "copy-down": ["copy down", "fill down"],
  };

  return [normalized, ...(aliases[normalized] ?? [])];
}

function matchesKeyword(answer: string, tokenSet: Set<string>, keyword: string) {
  const variants = keywordAliasVariants(keyword);

  for (const variant of variants) {
    if (!variant) {
      continue;
    }

    if (answer.includes(variant)) {
      return true;
    }

    const parts = variant.split(" ").filter(Boolean);
    if (parts.length === 1) {
      const token = parts[0];
      if (tokenSet.has(token) || tokenSet.has(stemToken(token))) {
        return true;
      }
    } else if (parts.every((part) => tokenSet.has(part) || tokenSet.has(stemToken(part)))) {
      return true;
    }
  }

  return false;
}

function pt(label: string, keywords: string[]): RemediationAnswerPoint {
  return { label, keywords };
}

const remediationBank: RemediationPracticeQuestion[] = [
  {
    id: "n5-word-styles",
    subjectCode: "n5",
    leak: "WORD_LAYOUT",
    topic: "N5 Word Layout",
    text: "Explain why heading styles are safer than manual bold-and-font-size formatting in a structured Word task.",
    answerPoints: [
      pt("styles carry structure", ["style", "structure"]),
      pt("automatic features depend on styles", ["automatic", "toc", "table of contents", "navigation"]),
      pt("manual formatting changes appearance only", ["appearance", "manual", "format"]),
    ],
    explanation:
      "Styles carry structural meaning for items like navigation and automatic tables of contents, while manual formatting only changes appearance.",
    extractedEvidenceIds: ["ev-n5-word-method"],
  },
  {
    id: "n5-word-merge",
    subjectCode: "n5",
    leak: "MAIL_MERGE",
    topic: "N5 Mail Merge",
    text: "Write the correct mail merge sequence from starting the main document to producing the merged output.",
    answerPoints: [
      pt("main document prepared", ["main"]),
      pt("data source connected", ["data", "source"]),
      pt("merge fields inserted", ["merge field", "field"]),
      pt("preview checked", ["preview"]),
      pt("final output completed", ["finish", "complete", "merged output"]),
    ],
    explanation:
      "A stable merge sequence is: prepare the main document, connect the data source, insert merge fields, preview, then complete the merge output.",
    extractedEvidenceIds: ["ev-n5-lab-labels", "ev-n5-word-method"],
  },
  {
    id: "n5-excel-if",
    subjectCode: "n5",
    leak: "EXCEL_FUNCTIONS",
    topic: "N5 Spreadsheet Functions",
    text: "State when COUNTIF is more appropriate than SUM or AVERAGE in an exam spreadsheet task.",
    answerPoints: [
      pt("it counts items", ["count"]),
      pt("it uses a condition", ["criteria", "condition"]),
      pt("it is not for totals or averages", ["sum", "average", "not total"]),
    ],
    explanation:
      "COUNTIF is used when the task asks for the number of cells meeting a condition, not the total or average of values.",
    extractedEvidenceIds: ["ev-n5-spreadsheet-method", "ev-n5-func-auditor"],
  },
  {
    id: "n5-excel-reference",
    subjectCode: "n5",
    leak: "EXCEL_REFERENCING",
    topic: "N5 References",
    text: "Why is `$F$1` safer than `F1` when a tax rate must remain fixed during copy-down?",
    answerPoints: [
      pt("absolute reference", ["absolute", "$f$1", "fixed reference"]),
      pt("locks the source cell", ["lock", "fixed"]),
      pt("prevents drift during copy-down", ["copy", "drift", "down"]),
    ],
    explanation:
      "An absolute reference locks the source cell so the copied formula keeps using the same rate instead of drifting row by row.",
    extractedEvidenceIds: ["ev-n5-spreadsheet-method", "ev-n5-func-auditor"],
  },
  {
    id: "n5-sort-filter",
    subjectCode: "n5",
    leak: "SORT_FILTER",
    topic: "N5 Sort and Filter",
    text: "Which tab controls sorting and filtering in Excel, and why does that matter under timed conditions?",
    answerPoints: [
      pt("data tab named", ["data"]),
      pt("command location is known", ["tab", "command", "location"]),
      pt("saves time / reduces confusion", ["time", "quick", "fast", "confusion"]),
    ],
    explanation:
      "The Data tab controls sort and filter actions. Knowing the command location reduces wasted time and preventable menu confusion.",
    extractedEvidenceIds: ["ev-n5-spreadsheet-method"],
  },
  {
    id: "n5-print-output",
    subjectCode: "n5",
    leak: "PRINT_OUTPUT",
    topic: "N5 Output Control",
    text: "List two final checks a learner should do in Print Preview before submission.",
    answerPoints: [
      pt("orientation or page fit", ["orientation", "fit", "landscape", "portrait"]),
      pt("margins or scaling", ["margin", "scaling", "scale"]),
      pt("correct content/pages visible", ["page", "content", "visible", "preview"]),
    ],
    explanation:
      "Print Preview should be used to confirm things like orientation, page fit, margins, scaling, and whether the correct content is visible.",
    extractedEvidenceIds: ["ev-n5-file-print-loss"],
  },
  {
    id: "n5-instruction",
    subjectCode: "n5",
    leak: "INSTRUCTION_CONTROL",
    topic: "N5 Instruction Control",
    text: "What is the difference between an instruction that says 'round to 2 decimals' and one that says 'display 2 decimals'?",
    answerPoints: [
      pt("round changes value", ["round", "value", "stored"]),
      pt("display changes appearance", ["display", "format", "appearance"]),
      pt("they are not the same", ["different", "not same"]),
    ],
    explanation:
      "Rounding changes the stored numeric result, while display formatting changes only how the value appears on screen or paper.",
    extractedEvidenceIds: ["ev-n5-file-print-loss", "ev-n5-intervention-order"],
  },
  {
    id: "n5-time",
    subjectCode: "n5",
    leak: "TIME_DISCIPLINE",
    topic: "N5 Exam Discipline",
    text: "Write the enforced four-step intervention routine used to protect marks under time pressure.",
    answerPoints: [
      pt("read", ["read"]),
      pt("plan", ["plan"]),
      pt("execute", ["execute", "do"]),
      pt("verify", ["verify", "check"]),
    ],
    explanation:
      "The routine is read, plan, execute, verify. It exists to stop panic, random clicking, and unverified submission.",
    extractedEvidenceIds: ["ev-n5-intervention-order"],
  },
  {
    id: "n5-notebook",
    subjectCode: "n5",
    leak: "NOTEBOOK_WORKFLOW",
    topic: "N5 Notebook Workflow",
    text: "Why can weak notebook organisation reduce marks even if some content is correct?",
    answerPoints: [
      pt("evidence can be lost", ["evidence"]),
      pt("workflow/sequence breaks", ["workflow", "sequence", "organisation"]),
      pt("later tasks are affected", ["later", "task", "reuse", "retrieve"]),
    ],
    explanation:
      "Notebook organisation affects whether the learner can capture, retrieve, and reuse the required evidence and outputs across linked tasks.",
    extractedEvidenceIds: ["ev-n5-later-model-weights"],
  },
  {
    id: "n5-integration",
    subjectCode: "n5",
    leak: "INTEGRATION_CONTROL",
    topic: "N5 Integration",
    text: "State why saving one subtask output in the wrong folder can damage marks in a later integrated section.",
    answerPoints: [
      pt("tasks are linked", ["linked", "integration"]),
      pt("later step needs the output", ["later", "next", "task", "output"]),
      pt("wrong path/folder breaks the chain", ["folder", "path", "wrong place"]),
    ],
    explanation:
      "Integration tasks depend on the correct output being available in the correct place for the next instruction in the chain.",
    extractedEvidenceIds: ["ev-n5-later-model-weights", "ev-n5-legacy-vs-later"],
  },
  {
    id: "n6-comms",
    subjectCode: "n6",
    leak: "COMMUNICATION_THEORY",
    topic: "N6 Communication Theory",
    text: "Differentiate between synchronous and asynchronous communication in one sentence each.",
    answerPoints: [
      pt("synchronous is real-time", ["synchronous", "real-time", "live"]),
      pt("asynchronous is delayed", ["asynchronous", "later", "delayed"]),
    ],
    explanation:
      "Synchronous communication happens live in the same session. Asynchronous communication allows replies at different times.",
    extractedEvidenceIds: ["ev-n6-theory-bank", "ev-n6-module3-pattern"],
  },
  {
    id: "n6-cloud",
    subjectCode: "n6",
    leak: "CLOUD_COLLAB",
    topic: "N6 Cloud Collaboration",
    text: "What is the first setting that must be checked before a shared cloud notebook can work correctly for a partner?",
    answerPoints: [
      pt("permissions/access rights", ["permission", "access", "rights"]),
      pt("sharing setup", ["share", "shared"]),
    ],
    explanation:
      "The first check is permissions or access rights. If those are wrong, the collaboration workflow fails immediately.",
    extractedEvidenceIds: ["ev-n6-practical-guide", "ev-n6-memo-marking"],
  },
  {
    id: "n6-notebook",
    subjectCode: "n6",
    leak: "NOTEBOOK_WORKFLOW",
    topic: "N6 Notebook Workflow",
    text: "Explain why notebook organisation is treated as workflow control rather than just neatness in N6.",
    answerPoints: [
      pt("evidence/notes must be retrievable", ["evidence", "retrieve", "find"]),
      pt("sequence matters", ["sequence", "workflow", "organisation"]),
      pt("later tasks depend on it", ["later", "task", "reuse"]),
    ],
    explanation:
      "Notebook work affects whether evidence, notes, and later task outputs can be found and reused correctly under pressure.",
    extractedEvidenceIds: ["ev-n6-practical-guide", "ev-n6-current-paper-baseline"],
  },
  {
    id: "n6-explanation",
    subjectCode: "n6",
    leak: "THEORY_EXPLANATION",
    topic: "N6 Theory Explanation",
    text: "Why do one-word answers often lose marks in N6 theory even when the learner knows the topic?",
    answerPoints: [
      pt("explanation is required", ["explain", "detail", "full sentence", "sentence"]),
      pt("terminology matters", ["terminology", "terms", "technical"]),
      pt("one word is incomplete", ["one-word", "incomplete", "too short"]),
    ],
    explanation:
      "N6 theory often rewards explanation quality, accurate terminology, and complete meaning, not just a familiar word.",
    extractedEvidenceIds: ["ev-n6-theory-bank"],
  },
  {
    id: "n6-screenshot",
    subjectCode: "n6",
    leak: "SCREENSHOT_EVIDENCE",
    topic: "N6 Evidence Control",
    text: "Why is naming and storing screenshots correctly part of assessment quality rather than an optional admin step?",
    answerPoints: [
      pt("they are evidence", ["evidence"]),
      pt("they must be identifiable", ["identify", "name", "label"]),
      pt("they must be reusable/stored correctly", ["reuse", "file", "store", "workflow"]),
    ],
    explanation:
      "Evidence is only useful if it can be identified, stored, and reused correctly when the task chain or lecturer review needs it.",
    extractedEvidenceIds: ["ev-n6-practical-guide", "ev-n6-memo-marking"],
  },
  {
    id: "n6-database-logic",
    subjectCode: "n6",
    leak: "DATABASE_LOGIC",
    topic: "N6 Database Logic",
    text: "Why is explaining query logic important instead of only clicking until the right-looking output appears?",
    answerPoints: [
      pt("logic/criteria matter", ["logic", "criteria", "condition"]),
      pt("why the output appears matters", ["why", "output", "result"]),
      pt("guessing is unstable", ["guess", "menu", "not reliable"]),
    ],
    explanation:
      "Database marks are more stable when the learner understands the criteria and logic behind the output instead of guessing through menus.",
    extractedEvidenceIds: ["ev-n6-theory-bank"],
  },
  {
    id: "n6-integration",
    subjectCode: "n6",
    leak: "INTEGRATION_CONTROL",
    topic: "N6 Integration Control",
    text: "What is the main risk when a learner treats linked tasks as isolated pieces in a full workflow paper?",
    answerPoints: [
      pt("tasks are linked", ["linked", "workflow"]),
      pt("failure can cascade", ["cascade", "chain", "later"]),
      pt("later outputs can break", ["output", "missing", "unusable"]),
    ],
    explanation:
      "Linked tasks can collapse when an earlier output is missing, wrong, or unusable by a later step.",
    extractedEvidenceIds: ["ev-n6-current-paper-baseline", "ev-n6-memo-marking"],
  },
  {
    id: "n6-output",
    subjectCode: "n6",
    leak: "PRINT_OUTPUT",
    topic: "N6 Output Verification",
    text: "Why should chart and page-layout checks still happen after the main calculations are correct?",
    answerPoints: [
      pt("output still carries marks", ["output", "marks"]),
      pt("layout/chart readability matters", ["layout", "chart", "readable", "presentation"]),
      pt("verification prevents final loss", ["verify", "check", "print"]),
    ],
    explanation:
      "Advanced practical work still loses marks through unreadable output, weak chart presentation, and unchecked print layout.",
    extractedEvidenceIds: ["ev-n6-current-paper-baseline"],
  },
  {
    id: "cat-html",
    subjectCode: "cat",
    leak: "HTML_SYNTAX",
    topic: "CAT HTML Syntax",
    text: "Why must a CAT learner test HTML in a browser after editing code in a text editor?",
    answerPoints: [
      pt("browser shows rendered output", ["browser", "render", "output"]),
      pt("broken paths or syntax are caught", ["path", "syntax", "broken"]),
    ],
    explanation:
      "CAT HTML is assessed as working output. Browser testing catches broken paths, structure issues, and rendering mistakes.",
  },
  {
    id: "cat-database",
    subjectCode: "cat",
    leak: "DATABASE_LOGIC",
    topic: "CAT Database Logic",
    text: "What is the difference between entering a correct-looking value and designing a correct field type or validation rule?",
    answerPoints: [
      pt("field type / validation shapes structure", ["field", "type", "validation", "structure"]),
      pt("single value proves little", ["value", "one-off", "single"]),
      pt("future data quality is protected", ["future", "data quality", "integrity"]),
    ],
    explanation:
      "A correct field type or validation rule protects future data integrity, while one correct value proves very little about design quality.",
  },
];

function uniqueById(items: RemediationPracticeQuestion[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });
}

export function evaluateRemediationAnswer(
  question: RemediationPracticeQuestion,
  answer: string
): RemediationEvaluation {
  const normalizedAnswer = normalizeTextForMatch(answer);
  const tokenSet = buildTokenSet(answer);
  const tokenCount = normalizedAnswer.split(" ").filter(Boolean).length;
  const matchedPoints = question.answerPoints.filter((point) =>
    point.keywords.some((keyword) => matchesKeyword(normalizedAnswer, tokenSet, keyword))
  );
  const earnedPoints = matchedPoints.length;
  const totalPoints = question.answerPoints.length;
  const percent = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const verdict =
    percent >= 75 && tokenCount >= 8
      ? "strong"
      : percent >= 40 || tokenCount >= 4
        ? "partial"
        : "weak";

  return {
    earnedPoints,
    totalPoints,
    percent,
    verdict,
    matchedPoints: matchedPoints.map((point) => point.label),
    missedPoints: question.answerPoints
      .filter((point) => !matchedPoints.includes(point))
      .map((point) => point.label),
  };
}

export function getRemediationQuestions(params: {
  subjectCode: SubjectCode;
  focusLeaks?: LeakCode[];
  activeAssessment?: InterventionAssessment | null;
  limit?: number;
}) {
  const { subjectCode, focusLeaks = [], activeAssessment, limit = 6 } = params;

  const leakDriven = focusLeaks.flatMap((leak) =>
    remediationBank.filter(
      (question) => question.subjectCode === subjectCode && question.leak === leak
    )
  );

  const assessmentDriven = (activeAssessment?.questions ?? []).flatMap((question) =>
    remediationBank.filter(
      (candidate) =>
        candidate.subjectCode === subjectCode && candidate.leak === question.leak
    )
  );

  const subjectFallback = remediationBank.filter(
    (question) => question.subjectCode === subjectCode
  );

  return uniqueById([...leakDriven, ...assessmentDriven, ...subjectFallback]).slice(
    0,
    limit
  );
}
