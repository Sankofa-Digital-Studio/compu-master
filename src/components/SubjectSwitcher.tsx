"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getSubjectCatalog } from "@/lib/interventionCatalog";
import type { SubjectCode } from "@/lib/interventionAttempt";
import {
  readStoredStudentCode,
  subscribeToStudentSession,
} from "@/lib/studentSession";

type SubjectSwitcherProps = {
  currentSubject: SubjectCode;
  pathname: string;
};

export default function SubjectSwitcher({
  currentSubject,
  pathname,
}: SubjectSwitcherProps) {
  const hasLockedStudent = useSyncExternalStore(
    subscribeToStudentSession,
    () => Boolean(readStoredStudentCode()),
    () => false
  );

  if (hasLockedStudent) {
    const current = getSubjectCatalog().find((subject) => subject.code === currentSubject);

    return (
      <div className="flex flex-wrap items-center gap-3">
        <div className="rounded-full bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-sm">
          {current?.title ?? currentSubject.toUpperCase()}
        </div>
        <Link
          href={{ pathname: "/students", query: { subject: currentSubject } }}
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200 dark:hover:bg-zinc-800"
        >
          Change in Student Access
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {getSubjectCatalog().map((subject) => {
        const isActive = subject.code === currentSubject;

        return (
          <Link
            key={subject.code}
            href={{ pathname, query: { subject: subject.code } }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              isActive
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-zinc-900 dark:text-slate-200 dark:ring-zinc-700 dark:hover:bg-zinc-800"
            }`}
          >
            {subject.title}
          </Link>
        );
      })}
    </div>
  );
}
