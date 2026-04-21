"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { getNavigationGuide } from "@/lib/navigationGuide";
import {
  readStoredAllocatedNumber,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCode,
  subscribeToStudentSession,
} from "@/lib/studentSession";

export default function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const studentName = useSyncExternalStore(
    subscribeToStudentSession,
    readStoredStudentName,
    () => ""
  );
  const allocatedNumber = useSyncExternalStore(
    subscribeToStudentSession,
    readStoredAllocatedNumber,
    () => ""
  );
  const studentCode = useSyncExternalStore(
    subscribeToStudentSession,
    readStoredStudentCode,
    () => ""
  );

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handlePointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const closeMenu = () => setIsOpen(false);
  const hasProfile = Boolean(studentCode);
  const guide = getNavigationGuide(pathname);

  return (
    <nav className="relative z-[120] isolate border-b border-amber-100 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-16 items-center justify-between gap-4 py-3">
          <div className="min-w-0 flex-1">
            <Link
              href={{ pathname: "/", query: { subject: subjectCode } }}
              className="text-xl font-black tracking-tight text-slate-900 dark:text-white"
              onClick={closeMenu}
            >
              Sankofa Digital
            </Link>
            <div className="mt-1 text-xs font-medium uppercase tracking-[0.22em] text-slate-400">
              Computer Mastery
            </div>
          </div>

          <div ref={menuRef} className="relative z-[130]">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls="primary-navigation-panel"
              onClick={() => setIsOpen((open) => !open)}
              className="flex min-h-12 min-w-[5.5rem] items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold uppercase tracking-[0.18em] text-slate-700 shadow-sm transition hover:border-amber-300 hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-200"
            >
              Menu
            </button>

            <div
              id="primary-navigation-panel"
              aria-hidden={!isOpen}
              className={`absolute right-0 top-full z-[140] mt-3 w-[20rem] origin-top-right rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-200/60 transition-all duration-200 ease-out dark:border-zinc-800 dark:bg-zinc-900 sm:w-[22rem] ${
                isOpen
                  ? "pointer-events-auto translate-y-0 opacity-100"
                  : "pointer-events-none -translate-y-2 opacity-0"
              }`}
            >
              <div className="mb-4 rounded-2xl bg-slate-950 px-4 py-4 text-white">
                <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300">
                  Current Stream
                </div>
                <div className="mt-2 text-lg font-bold uppercase">{subjectCode}</div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2">
                  <Link
                    href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
                    onClick={closeMenu}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href={{ pathname: "/exam", query: { subject: subjectCode } }}
                    onClick={closeMenu}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Active Gate
                  </Link>
                  <Link
                    href={{ pathname: "/practice", query: { subject: subjectCode } }}
                    onClick={closeMenu}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Recovery
                  </Link>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400">
                    Student Profile
                  </div>
                  {hasProfile ? (
                    <>
                      <div className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                        {studentName}
                      </div>
                      <div className="mt-1 text-sm text-slate-500">
                        Access number: {allocatedNumber || "Not set"}
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      No student profile is locked on this device yet. Open student access to continue.
                    </p>
                  )}
                </div>

                <details className="rounded-2xl border border-slate-200 bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-950">
                  <summary className="cursor-pointer list-none text-sm font-bold text-slate-900 dark:text-white">
                    {guide.pageTitle} Guide
                  </summary>
                  <div className="mt-3 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                    <p>{guide.summary}</p>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                        What To Do
                      </div>
                      <div className="mt-2 space-y-2">
                        {guide.whatToDo.map((item) => (
                          <p key={item}>{item}</p>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                        What Results Mean
                      </div>
                      <div className="mt-2 space-y-2">
                        {guide.resultsMean.map((item) => (
                          <p key={item}>{item}</p>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl bg-amber-50 px-3 py-3 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
                      <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">
                        Next Step
                      </span>
                      <span className="mt-1 block">{guide.nextStep}</span>
                    </div>
                    <Link
                      href={{ pathname: "/guide", query: { subject: subjectCode } }}
                      onClick={closeMenu}
                      className="block rounded-xl border border-slate-300 px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
                    >
                      Full App Guide
                    </Link>
                  </div>
                </details>

                <Link
                  href={{ pathname: "/students", query: { subject: subjectCode } }}
                  onClick={closeMenu}
                  className="block rounded-xl bg-amber-600 px-3 py-3 text-center text-sm font-bold text-white hover:bg-amber-700"
                >
                  {hasProfile ? "Open Student Profile" : "Open Student Access"}
                </Link>

                <Link
                  href={{ pathname: "/support", query: { subject: subjectCode } }}
                  onClick={closeMenu}
                  className="block rounded-xl border border-slate-300 px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-950"
                >
                  Report Issue
                </Link>

                <Link
                  href="/teacher-access"
                  onClick={closeMenu}
                  className="block rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-950"
                >
                  Lecturer Access
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
