"use client";

import Link from "next/link";
import type { SubjectCode } from "@/lib/interventionAttempt";

export default function StudentHelpFab({
  subjectCode,
  className = "",
}: {
  subjectCode: SubjectCode;
  className?: string;
}) {
  return (
    <Link
      href={{ pathname: "/support", query: { subject: subjectCode } }}
      className={`fixed bottom-4 right-4 z-[160] rounded-full bg-slate-900 px-4 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-lg hover:bg-slate-800 ${className}`}
      aria-label="Report issue"
    >
      Report issue
    </Link>
  );
}
