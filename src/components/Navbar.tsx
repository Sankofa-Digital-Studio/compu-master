"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { readStoredSubjectCode } from "@/lib/studentSession";

export default function Navbar() {
  const searchParams = useSearchParams();
  const subjectCode = resolveSubjectCode(
    searchParams.get("subject"),
    null
  ) ?? readStoredSubjectCode();

  return (
    <nav className="border-b border-gray-200 bg-white dark:bg-zinc-950 dark:border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-4">
          <div className="flex-shrink-0 flex items-center">
            <Link
              href={{ pathname: "/", query: { subject: subjectCode } }}
              className="text-xl font-bold tracking-tight text-amber-600 dark:text-amber-400"
            >
              Computer Pressure System
            </Link>
          </div>
          <div className="hidden sm:flex sm:space-x-8">
            <Link
              href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
              className="text-gray-900 dark:text-gray-300 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-amber-600 transition-colors"
            >
              Dashboard
            </Link>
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
            Locked intervention for N5, N6, and CAT internal or final exam windows
          </div>
        </div>
      </div>
    </nav>
  );
}
