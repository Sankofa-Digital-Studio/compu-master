"use client";

import Link from "next/link";
import { getSubjectCatalog } from "@/lib/interventionCatalog";
import type { SubjectCode } from "@/lib/interventionAttempt";

type SubjectSwitcherProps = {
  currentSubject: SubjectCode;
  pathname: string;
};

export default function SubjectSwitcher({
  currentSubject,
  pathname,
}: SubjectSwitcherProps) {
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
