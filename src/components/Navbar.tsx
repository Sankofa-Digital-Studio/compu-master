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
  const subjectCode = resolveSubjectCode(
    searchParams.get("subject"),
    null
  ) ?? readStoredSubjectCode();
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
    <nav className="border-b border-gray-200 bg-white dark:bg-zinc-950 dark:border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-4">
          <div className="flex-shrink-0 flex items-center">
            <Link
              href={{ pathname: "/", query: { subject: subjectCode } }}
              className="text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400"
            >
              Sankofa Digital Edu_Labs
            </Link>
          </div>
          <div className="hidden sm:flex sm:space-x-8">
            <Link
              href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
              className="text-gray-900 dark:text-gray-300 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-amber-600 transition-colors"
            >
              Dashboard
            </Link>
            <details className="group relative inline-flex items-center">
              <summary className="list-none cursor-pointer text-gray-500 dark:text-gray-400 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-amber-600 transition-colors">
                Students
              </summary>
              <div className="absolute left-0 top-full z-20 mt-3 w-[24rem] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                <div className="space-y-4">
                  {groupedStudents.map((group) => (
                    <div key={group.subjectCode}>
                      <div className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-600">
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
                  <Link
                    href={{ pathname: "/students", query: { subject: subjectCode } }}
                    className="block rounded-xl bg-amber-600 px-3 py-3 text-center text-sm font-bold text-white hover:bg-amber-700"
                  >
                    Open Student Access
                  </Link>
                </div>
              </div>
            </details>
            <Link
              href={{ pathname: "/practice", query: { subject: subjectCode } }}
              className="text-gray-500 dark:text-gray-400 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-amber-600 transition-colors"
            >
              Recovery
            </Link>
            <Link
              href={{ pathname: "/exam", query: { subject: subjectCode } }}
              className="text-gray-500 dark:text-gray-400 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-amber-600 transition-colors"
            >
              Active Gate
            </Link>
            <Link
              href="/admin"
              className="text-gray-500 dark:text-gray-400 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-amber-600 transition-colors"
            >
              Teacher
            </Link>
          </div>
          <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 text-right">
            Computer Mastery System for CAT, N5, and N6
          </div>
        </div>
      </div>
    </nav>
  );
}
