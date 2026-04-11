"use client";

import { useState } from "react";
import Link from "next/link";

function generatePracticeQuestions() {
  const taxRates = [10, 15, 20][Math.floor(Math.random() * 3)];
  const discountThresholds = [5000, 10000, 15000][Math.floor(Math.random() * 3)];

  return [
    {
      id: 1,
      topic: "Advanced Spreadsheets - IF Statements",
      text: `Create an IF statement that calculates a ${taxRates}% tax on sales if the total sales are greater than R${discountThresholds}, otherwise it calculates a 5% tax. The total sales amount is in cell B2.`,
      correctAnswerKeywords: ["=IF", `B2>${discountThresholds}`, `${taxRates}%`, "5%", "B2*0.05"],
      explanation: `To solve this, use the IF function. The syntax is =IF(logical_test, value_if_true, value_if_false).\n1. Logical test: Is B2 > ${discountThresholds}?\n2. Value if true: Calculate ${taxRates}% of B2 (B2 * ${taxRates / 100}).\n3. Value if false: Calculate 5% of B2 (B2 * 0.05).\nExample Answer: =IF(B2>${discountThresholds}, B2*${taxRates / 100}, B2*0.05)`,
    },
    {
      id: 2,
      topic: "Text Manipulation - Mail Merge",
      text: "List the 3 main documents required to perform a successful Mail Merge in MS Word.",
      correctAnswerKeywords: ["main document", "data source", "merged document"],
      explanation: "A Mail Merge requires:\n1. Main Document: The template containing standard text.\n2. Data Source: The list of variable data (for example an Excel spreadsheet with names and addresses).\n3. Merged Document: The final output produced by combining the first two.",
    }
  ];
}

export default function PracticePage() {
  const [questions] = useState(() => generatePracticeQuestions());
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackResult, setFeedbackResult] = useState<"correct" | "incorrect" | null>(null);

  const currentQuestion = questions[currentQuestionIndex];

  const checkAnswer = () => {
    const answerLower = answer.toLowerCase();
    const isCorrect = currentQuestion.correctAnswerKeywords.some((kw: string) => answerLower.includes(kw.toLowerCase()));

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
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Teacher-Controlled Recovery</h1>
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
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Your Answer / Formula:</label>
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
          <div className={`p-6 rounded-lg mb-6 border ${feedbackResult === "correct" ? "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800" : "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800"}`}>
            <h3 className={`text-xl font-bold mb-2 ${feedbackResult === "correct" ? "text-green-800 dark:text-green-300" : "text-red-800 dark:text-red-300"}`}>
              {feedbackResult === "correct" ? "Correct enough for this drill." : "Not correct yet. Fix the method."}
            </h3>
            <div className="mt-4 text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              <strong>Explanation & Method:</strong><br />
              {currentQuestion.explanation}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center gap-4">
        <Link href="/dashboard" className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
          Back to dashboard
        </Link>

        {showFeedback && (
          currentQuestionIndex === questions.length - 1 ? (
            <Link
              href="/dashboard"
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
          )
        )}
      </div>
    </div>
  );
}
