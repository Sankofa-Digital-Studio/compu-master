"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import SubjectSwitcher from "@/components/SubjectSwitcher";
import {
  getSubjectCatalog,
  getSubjectDefinition,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import { readStoredSubjectCode, writeStoredSubjectCode } from "@/lib/studentSession";
import { catApplicationDescriptors } from "@/lib/catIntervention";

function HomeContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const subject = getSubjectDefinition(subjectCode);

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-slate-50 dark:bg-zinc-950 px-4 sm:px-6 lg:px-8 py-20">
      <main className="max-w-5xl mx-auto text-center">
        <div className="mb-8">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-600 mb-4">
          Locked Intervention Mode
        </p>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-8">
          {subject.title} Pressure System
        </h1>
        <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 mb-10 max-w-3xl mx-auto leading-relaxed">
          {subject.description} One gate at a time. Fixed timer. No self-selection.
          Accuracy, speed, manipulation quality, and instruction control are all tracked.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
          <Link
            href={{ pathname: "/exam", query: { subject: subjectCode } }}
            className="w-full sm:w-auto px-8 py-4 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg shadow-lg hover:shadow-xl transition-all text-lg"
          >
            Open Active Gate
          </Link>
          <Link
            href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
            className="w-full sm:w-auto px-8 py-4 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-900 dark:text-white font-bold rounded-lg shadow-sm transition-all text-lg"
          >
            View Dashboard
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mt-12 text-left">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-zinc-800">
            <h3 className="text-xl font-semibold mb-3 text-slate-900 dark:text-white">
              Single-Gate Release
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Students do not pick the next task. Only one released test is available until it is completed and locked.
            </p>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-zinc-800">
            <h3 className="text-xl font-semibold mb-3 text-slate-900 dark:text-white">
              Non-Restart Timer
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Once a gate starts, the timer keeps running. Refreshing or leaving does not reset the attempt.
            </p>
          </div>
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-zinc-800">
            <h3 className="text-xl font-semibold mb-3 text-slate-900 dark:text-white">
              Leak Exposure
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Results are stored against rubric leaks so remediation can target the exact reason marks are being lost.
            </p>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">
            Streams Covered
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {getSubjectCatalog().map((stream) => (
              <div key={stream.code}>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {stream.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {stream.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {subjectCode === "cat" ? (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">
              CAT Gate Structure
            </h2>
            <p className="mb-6 text-sm text-slate-600 dark:text-slate-400">
              CAT is split by application. Each gate builds progressively inside one application, and the final task in that gate is a full application combination before the mastery exam unlocks.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {catApplicationDescriptors.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800"
                >
                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-amber-600">
                    {item.label}
                  </div>
                  <h3 className="mt-2 font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">{item.scope}</p>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                    {item.lens}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading home...</div>}>
      <HomeContent />
    </Suspense>
  );
}
