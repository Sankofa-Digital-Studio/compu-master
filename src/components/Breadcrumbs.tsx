"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { readStoredSubjectCodeOptional } from "@/lib/studentSession";
import { resolveSubjectCode } from "@/lib/interventionCatalog";

type Crumb = {
  label: string;
  href?: string;
};

const routeLabels: Record<string, string> = {
  students: "Student Access",
  dashboard: "Dashboard",
  exam: "Active Gate",
  practice: "Recovery",
  support: "Support",
  guide: "Guide",
  admin: "Lecturer Console",
  "teacher-access": "Lecturer Access",
};

function toLabel(segment: string) {
  return routeLabels[segment] ?? segment.replace(/-/g, " ");
}

export default function Breadcrumbs() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCodeOptional();

  if (!pathname || pathname === "/") {
    return null;
  }

  const segments = pathname.split("/").filter(Boolean);
  const crumbs: Crumb[] = [{ label: "Home", href: "/" }];
  let currentPath = "";
  const lecturerFlow = segments.some(
    (segment) => segment === "admin" || segment === "teacher-access"
  );

  for (const segment of segments) {
    currentPath += `/${segment}`;
    crumbs.push({
      label: toLabel(segment),
      href: currentPath,
    });
  }

  return (
    <div className="border-b border-slate-200 bg-white/80 px-4 py-2 text-xs text-slate-600 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-slate-300 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto whitespace-nowrap">
        <span
          className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${
            lecturerFlow
              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200"
              : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
          }`}
        >
          {lecturerFlow ? "Lecturer Flow" : "Student Flow"}
        </span>
        <span className="font-semibold uppercase tracking-[0.16em] text-slate-400">Path</span>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          const target = crumb.href
            ? crumb.href !== "/" && subjectCode
              ? `${crumb.href}?subject=${subjectCode}`
              : crumb.href
            : undefined;

          return (
            <span key={`${crumb.label}-${index}`} className="flex items-center gap-2">
              <span className="text-slate-300 dark:text-zinc-600">/</span>
              {isLast || !target ? (
                <span className="font-semibold capitalize text-slate-800 dark:text-slate-100">
                  {crumb.label}
                </span>
              ) : (
                <Link href={target} className="capitalize hover:text-amber-700 hover:underline">
                  {crumb.label}
                </Link>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
