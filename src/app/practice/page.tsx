"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import SubjectSwitcher from "@/components/SubjectSwitcher";
import { getSubjectDefinition, resolveSubjectCode } from "@/lib/interventionCatalog";
import { readStoredSubjectCode, writeStoredSubjectCode } from "@/lib/studentSession";

type PracticeQuestion = {
  id: number;
  topic: string;
  text: string;
  correctAnswerKeywords: string[];
  explanation: string;
};

function generatePracticeQuestions(subjectCode: "n5" | "n6" | "cat"): PracticeQuestion[] {
  if (subjectCode === "cat") {
    return [
      {
        id: 1,
        topic: "CAT Word Lens",
        text: "Explain why heading styles must be applied before inserting an automatic table of contents in Word.",
        correctAnswerKeywords: ["styles", "toc", "automatic", "heading"],
        explanation:
          "CAT memo marking checks method. If the learner formats headings manually instead of using heading styles, the automatic table of contents will not build correctly.",
      },
      {
        id: 2,
        topic: "CAT Excel Lens",
        text: "State why an absolute reference may be needed before copying a formula down a spreadsheet.",
        correctAnswerKeywords: ["fixed", "lock", "reference", "copy"],
        explanation:
          "An absolute reference locks the required source cell so the copied formulas do not drift and destroy later answers.",
      },
      {
        id: 3,
        topic: "CAT Access Lens",
        text: "What is the difference between setting a field type correctly and simply typing the right-looking value into a database table?",
        correctAnswerKeywords: ["validation", "field", "type", "structure"],
        explanation:
          "CAT database marks reward structure. A correct field type or validation rule controls future data quality; a one-off value does not prove the database is designed properly.",
      },
      {
        id: 4,
        topic: "CAT HTML Lens",
        text: "Why should a CAT learner test the page in a browser after editing the HTML file in a text editor?",
        correctAnswerKeywords: ["browser", "output", "path", "render"],
        explanation:
          "HTML is marked as working web output, not only as typed code. Browser checking catches path, layout, and syntax issues before submission.",
      },
      {
        id: 5,
        topic: "CAT Theory Support",
        text: "Explain why CAT theory is kept separate from practical, except when the theory helps the learner interpret or execute the practical task better.",
        correctAnswerKeywords: ["interpret", "execute", "practical", "theory"],
        explanation:
          "Theory and practical are separate exam spaces, but theory still supports practical work when it improves question reading, terminology, judgement, and tool choice.",
      },
    ];
  }

  if (subjectCode === "n6") {
    return [
      {
        id: 1,
        topic: "N6 Cloud Collaboration",
        text: "State the first thing a student should verify before sharing a cloud notebook with a class group.",
        correctAnswerKeywords: ["permission", "access"],
        explanation:
          "The first verification step is sharing permissions or access rights. Without correct permissions, the notebook workflow fails even if the content is correct.",
      },
      {
        id: 2,
        topic: "N6 Communication Theory",
        text: "Differentiate between synchronous and asynchronous communication in one sentence each.",
        correctAnswerKeywords: ["real-time", "later"],
        explanation:
          "Synchronous communication happens in real time, while asynchronous communication allows responses at different times.",
      },
    ];
  }

  const taxRates = [10, 15, 20][Math.floor(Math.random() * 3)];
  const discountThresholds = [5000, 10000, 15000][Math.floor(Math.random() * 3)];

  return [
    {
      id: 1,
      topic: "N5 Advanced Spreadsheets - IF Statements",
      text: `Create an IF statement that calculates a ${taxRates}% tax on sales if the total sales are greater than R${discountThresholds}, otherwise it calculates a 5% tax. The total sales amount is in cell B2.`,
      correctAnswerKeywords: ["=IF", `B2>${discountThresholds}`, `${taxRates}%`, "5%", "B2*0.05"],
      explanation: `Use the IF function with a logical test, a true branch, and a false branch. Example: =IF(B2>${discountThresholds}, B2*${taxRates / 100}, B2*0.05)`,
    },
    {
      id: 2,
      topic: "N5 Mail Merge",
      text: "List the three main documents required to perform a successful Mail Merge in MS Word.",
      correctAnswerKeywords: ["main document", "data source", "merged document"],
      explanation:
        "A Mail Merge requires a main document, a data source, and the merged output document.",
    },
  ];
}

function PracticePageContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const subject = getSubjectDefinition(subjectCode);
  const questions = useMemo(
    () => generatePracticeQuestions(subjectCode),
    [subjectCode]
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackResult, setFeedbackResult] = useState<"correct" | "incorrect" | null>(null);

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);

  const currentQuestion = questions[currentQuestionIndex];

  const checkAnswer = () => {
    const answerLower = answer.toLowerCase();
    const isCorrect = currentQuestion.correctAnswerKeywords.some((kw) =>
      answerLower.includes(kw.toLowerCase())
    );

    setFeedbackResult(isCorrect ? "correct" : "incorrect");
    setShowFeedback(true);
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setAnswer("");
      setShowFeedback(false);
      setFeedbackResult(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-8 mt-6">
      <div className="mb-8">
        <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
      </div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
          {subject.title} Recovery
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Use this area only for directed remediation after a locked gate exposes a leak. This is not free-choice browsing.
        </p>
      </div>

      <div className="bg-white dark:bg-zinc-900 p-8 rounded-xl shadow-sm border border-slate-200 dark:border-zinc-800 mb-8">
        <div className="flex justify-between items-center mb-6 gap-4">
          <span className="inline-block px-3 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs font-bold rounded-full uppercase tracking-wider">
            {currentQuestion.topic}
          </span>
          <span className="text-sm font-medium text-slate-500">
            Question {currentQuestionIndex + 1} of {questions.length}
          </span>
        </div>

        <h2 className="text-2xl font-medium text-slate-900 dark:text-white mb-6 leading-relaxed">
          {currentQuestion.text}
        </h2>

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Your Answer / Method:
          </label>
          <textarea
            className="w-full h-32 p-4 border border-slate-300 dark:border-zinc-700 rounded-lg bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none resize-none"
            placeholder="Type your formula or explanation here..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={showFeedback}
          />
        </div>

        {!showFeedback ? (
          <button
            onClick={checkAnswer}
            disabled={!answer.trim()}
            className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-lg transition-colors"
          >
            Check Answer
          </button>
        ) : (
          <div
            className={`p-6 rounded-lg mb-6 border ${
              feedbackResult === "correct"
                ? "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800"
                : "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800"
            }`}
          >
            <h3
              className={`text-xl font-bold mb-2 ${
                feedbackResult === "correct"
                  ? "text-green-800 dark:text-green-300"
                  : "text-red-800 dark:text-red-300"
              }`}
            >
              {feedbackResult === "correct"
                ? "Correct enough for this drill."
                : "Not correct yet. Fix the method."}
            </h3>
            <div className="mt-4 text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              <strong>Explanation & Method:</strong>
              <br />
              {currentQuestion.explanation}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center gap-4">
        <Link
          href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
          className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          Back to dashboard
        </Link>

        {showFeedback &&
          (currentQuestionIndex === questions.length - 1 ? (
            <Link
              href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
              className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition-colors shadow-md"
            >
              Finish Recovery
            </Link>
          ) : (
            <button
              onClick={nextQuestion}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors"
            >
              Next Question
            </button>
          ))}
      </div>
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading recovery...</div>}>
      <PracticePageContent />
    </Suspense>
  );
}
