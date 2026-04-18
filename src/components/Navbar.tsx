"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { readStoredSubjectCode } from "@/lib/studentSession";
import type { SubjectCode } from "@/lib/interventionAttempt";
import type { StudentIdentity } from "@/lib/studentIdentity";

async function fetchStudents() {
  const response = await fetch("/api/intervention/students", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Failed to load students");
  }

  return (await response.json()) as {
    identities: StudentIdentity[];
  };
}

export default function Navbar() {
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const [students, setStudents] = useState<StudentIdentity[]>([]);

  useEffect(() => {
    let cancelled = false;

    fetchStudents()
      .then((payload) => {
        if (!cancelled) {
          setStudents(payload.identities);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStudents([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const groupedStudents = useMemo(
    () =>
      (["cat", "n5", "n6"] as SubjectCode[]).map((code) => ({
        subjectCode: code,
        students: students.filter((student) => student.subjectCode === code),
      })),
    [students]
  );

  return (
    <nav className="border-b border-amber-100 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-16 items-center justify-between gap-4 py-3">
          <div className="min-w-0 flex-1">
            <Link
              href={{ pathname: "/", query: { subject: subjectCode } }}
              className="text-xl font-black tracking-tight text-slate-900 dark:text-white"
            >
              Sankofa Digital
            </Link>
            <div className="mt-1 text-xs font-medium uppercase tracking-[0.22em] text-slate-400">
              Computer Mastery
            </div>
          </div>
          <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold uppercase tracking-[0.18em] text-slate-700 shadow-sm transition hover:border-amber-300 hover:text-amber-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-200">
              Menu
            </summary>
            <div className="absolute right-0 top-full z-30 mt-3 w-[20rem] rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-200/60 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-4 rounded-2xl bg-slate-950 px-4 py-4 text-white">
                <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300">
                  Selected Stream
                </div>
                <div className="mt-2 text-lg font-bold uppercase">{subjectCode}</div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">
                    Subjects
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(["cat", "n5", "n6"] as SubjectCode[]).map((code) => (
                      <Link
                        key={code}
                        href={{ pathname: "/", query: { subject: code } }}
                        className={`rounded-xl px-3 py-3 text-center text-sm font-bold uppercase transition ${
                          code === subjectCode
                            ? "bg-amber-500 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-950 dark:text-slate-200 dark:hover:bg-zinc-800"
                        }`}
                      >
                        {code}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <Link
                    href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href={{ pathname: "/exam", query: { subject: subjectCode } }}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Active Gate
                  </Link>
                  <Link
                    href={{ pathname: "/practice", query: { subject: subjectCode } }}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Recovery
                  </Link>
                </div>

                <div>
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">
                    Students
                  </div>
                  <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                    {groupedStudents.map((group) => (
                      <div key={group.subjectCode}>
                        <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-600">
                          {group.subjectCode}
                        </div>
                        <div className="space-y-2">
                          {group.students.length > 0 ? (
                            group.students.map((student) => (
                              <Link
                                key={`${student.subjectCode}-${student.studentCode}`}
                                href={{
                                  pathname: "/students",
                                  query: {
                                    subject: student.subjectCode,
                                    allocatedNumber: student.allocatedNumber,
                                  },
                                }}
                                className="block rounded-xl border border-slate-200 px-3 py-3 text-sm hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-950"
                              >
                                <div className="font-semibold text-slate-900 dark:text-white">
                                  {student.firstName} {student.lastName}
                                </div>
                                <div className="text-xs text-slate-500">
                                  Allocated number: {student.allocatedNumber}
                                </div>
                              </Link>
                            ))
                          ) : (
                            <Link
                              href={{ pathname: "/students", query: { subject: group.subjectCode } }}
                              className="block rounded-xl border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-500 hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-zinc-950"
                            >
                              No saved students yet. Open access setup.
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  href={{ pathname: "/students", query: { subject: subjectCode } }}
                  className="block rounded-xl bg-amber-600 px-3 py-3 text-center text-sm font-bold text-white hover:bg-amber-700"
                >
                  Open Student Access
                </Link>
              </div>
            </div>
          </details>
        </div>
      </div>
    </nav>
  );
}
