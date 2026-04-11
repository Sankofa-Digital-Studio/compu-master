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
    <div className="flex flex-col flex-1 items-center justify-center bg-[radial-gradient(circle_at_top,rgba(245,158,11,0.12),transparent_34%),linear-gradient(180deg,#fff7ed_0%,#f8fafc_42%,#eef2ff_100%)] px-4 py-20 sm:px-6 lg:px-8 dark:bg-zinc-950">
      <main className="mx-auto max-w-6xl">
        <div className="mb-8">
          <SubjectSwitcher currentSubject={subjectCode} pathname={pathname} />
        </div>
        <div className="grid gap-8 lg:grid-cols-[1.4fr,0.9fr] lg:items-start">
          <section className="rounded-[28px] border border-white/70 bg-white/90 p-8 text-left shadow-xl shadow-amber-100/40 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.25em] text-amber-600">
              Sankofa Digital Edu_Labs
            </p>
            <h1 className="mb-6 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Computer Mastery System
            </h1>
            <p className="mb-6 max-w-3xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              One teacher system for CAT, N5, and N6. Gates are released in sequence,
              timing stays locked, and the teacher can monitor all three streams from
              one control layer.
            </p>
            <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-200">
              Selected stream: <strong>{subject.title}</strong>. {subject.description}
            </div>

            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                href="/admin"
                className="w-full rounded-xl bg-amber-600 px-8 py-4 text-center text-lg font-bold text-white shadow-lg transition-all hover:bg-amber-700 sm:w-auto"
              >
                Open Teacher Control
              </Link>
              <Link
                href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
                className="w-full rounded-xl border border-slate-300 bg-white px-8 py-4 text-center text-lg font-bold text-slate-900 transition-all hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700 sm:w-auto"
              >
                Open Student Dashboard
              </Link>
              <Link
                href={{ pathname: "/exam", query: { subject: subjectCode } }}
                className="w-full rounded-xl border border-slate-300 bg-white px-8 py-4 text-center text-lg font-bold text-slate-900 transition-all hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700 sm:w-auto"
              >
                Open Active Gate
              </Link>
            </div>
          </section>

          <aside className="rounded-[28px] border border-slate-200 bg-slate-900 p-8 text-left text-slate-100 shadow-xl dark:border-zinc-800">
            <div className="mb-3 text-sm font-semibold uppercase tracking-[0.22em] text-amber-300">
              Teacher Access
            </div>
            <h2 className="mb-4 text-2xl font-bold">All Three Sides From One Entry</h2>
            <div className="space-y-4 text-sm leading-6 text-slate-300">
              <p>`CAT` stays split by application and theory.</p>
              <p>`N5` keeps coursework, qualification, and intervention tracking.</p>
              <p>`N6` keeps the higher practical and communication stream.</p>
              <p>`Teacher` can release gates, inspect scores, and move between all subjects from one panel.</p>
            </div>
          </aside>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 text-left sm:grid-cols-3">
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
