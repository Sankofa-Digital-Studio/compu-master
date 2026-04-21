"use client";

import { Suspense } from "react";
import { useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  readStoredAllocatedNumber,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCode,
} from "@/lib/studentSession";
import { resolveSubjectCode } from "@/lib/interventionCatalog";

function SupportPageContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const [issueType, setIssueType] = useState("sync");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const context = useMemo(
    () => ({
      route: pathname,
      subjectCode,
      studentCode: readStoredStudentCode(),
      studentName: readStoredStudentName(),
      allocatedNumber: readStoredAllocatedNumber(),
      userAgent:
        typeof window !== "undefined" ? window.navigator.userAgent.slice(0, 200) : "",
      timestamp: Date.now(),
    }),
    [pathname, subjectCode]
  );

  async function submitIssue() {
    if (!details.trim()) {
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch("/api/intervention/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventName: "issue_reported",
          subjectCode,
          metadata: {
            issueType,
            details: details.trim().slice(0, 1000),
            ...context,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("submit_failed");
      }

      setDetails("");
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="mx-auto mt-8 w-full max-w-3xl px-4 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-600">
          Pilot Support
        </p>
        <h1 className="mt-3 text-3xl font-black text-slate-900 dark:text-white">
          Report An Issue
        </h1>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          Use this to report pilot blockers. Context is captured automatically so support can
          triage quickly.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-slate-700 dark:text-slate-300">
            Issue type
            <select
              value={issueType}
              onChange={(event) => setIssueType(event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-950"
            >
              <option value="sync">Sync/Save</option>
              <option value="auth">Access/Login</option>
              <option value="assessment">Assessment flow</option>
              <option value="content">Content/Asset</option>
              <option value="ui">UI/Mobile</option>
            </select>
          </label>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-300">
            <div>Subject: {context.subjectCode}</div>
            <div>Student: {context.studentName || context.studentCode || "unlocked"}</div>
            <div>Allocated: {context.allocatedNumber || "n/a"}</div>
          </div>
        </div>

        <label className="mt-4 block text-sm text-slate-700 dark:text-slate-300">
          What happened?
          <textarea
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            className="mt-2 h-36 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-950"
            placeholder="Describe steps, expected result, actual result."
          />
        </label>

        <button
          type="button"
          onClick={() => void submitIssue()}
          disabled={status === "sending" || !details.trim()}
          className="mt-6 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold uppercase tracking-[0.16em] text-white disabled:opacity-50"
        >
          {status === "sending" ? "Sending..." : "Submit Issue"}
        </button>

        {status === "sent" ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-300">
            Issue submitted with context.
          </p>
        ) : null}
        {status === "failed" ? (
          <p className="mt-3 text-sm text-red-700 dark:text-red-300">
            Could not submit issue. Retry on a stable connection.
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading support...</div>}>
      <SupportPageContent />
    </Suspense>
  );
}
