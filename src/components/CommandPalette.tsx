"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { SubjectCode } from "@/lib/interventionAttempt";

type Item = { label: string; href: string };

export default function CommandPalette({
  subjectCode,
  isLecturer,
}: {
  subjectCode: SubjectCode;
  isLecturer: boolean;
}) {
  const [open, setOpen] = useState(false);
  const items = useMemo<Item[]>(
    () =>
      isLecturer
        ? [
            { label: "Overview", href: "/admin" },
            { label: "Roster", href: "/admin#roster" },
            { label: "Releases", href: "/admin#release" },
            { label: "Interventions", href: "/admin#support" },
            { label: "Uploads", href: "/admin#uploads" },
          ]
        : [
            { label: "Home", href: "/" },
            { label: "My Marks", href: `/dashboard?subject=${subjectCode}#dashboard-marks-priority` },
            { label: "Active Gate", href: `/exam?subject=${subjectCode}` },
            {
              label: subjectCode === "cat" ? "CAT Gates" : subjectCode === "n6" ? "N6 Gates" : "N5 Gates",
              href: subjectCode === "cat" ? "/cat-gates" : subjectCode === "n6" ? "/n6-gates" : "/n5-gates",
            },
            { label: "Recovery", href: `/practice?subject=${subjectCode}` },
            { label: "Support (assigned)", href: `/practice/support?subject=${subjectCode}&mode=support` },
            { label: "Resources (reading)", href: `/practice/support?subject=${subjectCode}&mode=resources` },
          ],
    [isLecturer, subjectCode]
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[200] bg-black/50 p-4" onClick={() => setOpen(false)}>
      <div
        className="mx-auto mt-20 max-w-xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
          Quick Actions
        </div>
        <div className="space-y-2">
          {items.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

