"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import CommandPalette from "@/components/CommandPalette";
import { isExamUxBundleEnabled } from "@/lib/uiBundleFlags";
import {
  clearStoredStudentIdentity,
  readStoredAllocatedNumber,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCode,
  subscribeToStudentSession,
} from "@/lib/studentSession";
import { getCriticalLearnerRows } from "@/lib/criticalLearners";

export default function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const [isOpen, setIsOpen] = useState(false);
  const [clearingStudent, setClearingStudent] = useState(false);
  const [clearingLecturer, setClearingLecturer] = useState(false);
  const [lecturerSessionActive, setLecturerSessionActive] = useState(false);
  const [menuError, setMenuError] = useState("");
  const [criticalCount, setCriticalCount] = useState<number | null>(null);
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
  const isLecturerArea = pathname.startsWith("/admin") || pathname.startsWith("/teacher-access");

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

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;
    fetch("/api/teacher-access/session", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled) {
          setLecturerSessionActive(Boolean(payload?.active));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLecturerSessionActive(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    let cancelled = false;
    if (!isLecturerArea) {
      setCriticalCount(null);
      return;
    }
    fetch("/api/intervention/admin", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (cancelled || !payload?.attempts) {
          return;
        }
        setCriticalCount(getCriticalLearnerRows(payload.attempts).length);
      })
      .catch(() => {
        if (!cancelled) {
          setCriticalCount(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isLecturerArea, pathname]);

  const closeMenu = () => setIsOpen(false);
  const hasProfile = Boolean(studentCode);
  const examUxBundle = isExamUxBundleEnabled();
  const isActivePath = (href: string) => {
    const normalized = href.split("?")[0].split("#")[0];
    return normalized === "/" ? pathname === "/" : pathname.startsWith(normalized);
  };
  const lecturerNavigationItems = [
    { label: "Overview", href: "/admin#release" },
    { label: "Roster", href: "/admin#roster" },
    { label: "Releases", href: "/admin#release" },
    { label: "Interventions", href: "/admin#support" },
    { label: "Uploads", href: "/admin#uploads" },
  ];
  const publicStudentNavigationItems = [
    { label: "Home", href: "/" },
    { label: "Student Access", href: `/students?subject=${subjectCode}` },
  ];
  const subjectGateNavigationItem =
    subjectCode === "cat"
      ? { label: "CAT Gates", href: "/cat-gates" }
      : subjectCode === "n6"
        ? { label: "N6 Gates", href: "/n6-gates" }
        : { label: "N5 Gates", href: "/n5-gates" };
  const lockedStudentNavigationItems = [
    { label: "My Marks", href: `/dashboard?subject=${subjectCode}#dashboard-marks-priority` },
    { label: "Active Gate", href: `/exam?subject=${subjectCode}` },
    subjectGateNavigationItem,
    { label: "Recovery", href: `/practice?subject=${subjectCode}` },
    {
      label: "Support (assigned)",
      href: `/practice/support?subject=${subjectCode}&mode=support`,
    },
    {
      label: "Resources (reading)",
      href: `/practice/support?subject=${subjectCode}&mode=resources`,
    },
  ];
  const primaryNavigationItems = isLecturerArea
    ? lecturerNavigationItems
    : [
        ...publicStudentNavigationItems,
        ...(hasProfile ? lockedStudentNavigationItems : []),
      ];

  const clearStudentSession = async () => {
    if (!window.confirm("Log out the current student on this device?")) {
      return;
    }
    setMenuError("");
    setClearingStudent(true);
    try {
      await fetch("/api/intervention/student-session", { method: "DELETE" });
    } catch {
      setMenuError("Server session could not be cleared. Local lock was still removed.");
    } finally {
      clearStoredStudentIdentity();
      setClearingStudent(false);
      closeMenu();
      window.location.href = `/students?subject=${subjectCode}`;
    }
  };

  const clearLecturerSession = async () => {
    if (!window.confirm("Log out lecturer access on this device?")) {
      return;
    }
    setMenuError("");
    setClearingLecturer(true);
    setIsOpen(false);
    try {
      await fetch("/api/teacher-access/session", { method: "DELETE" });
      window.location.href = "/teacher-access";
    } catch {
      setMenuError("Lecturer session could not be cleared right now.");
      setIsOpen(true);
      setClearingLecturer(false);
    }
  };

  return (
    <nav className="relative z-[120] isolate border-b border-amber-500/20 bg-[#060402]/92 text-amber-50 shadow-lg shadow-black/30 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-16 items-center justify-between gap-4 py-3">
          <div className="min-w-0 flex-1">
            <Link
              href="/"
              className="text-xl font-black tracking-tight text-amber-100"
              onClick={closeMenu}
            >
              Sankofa Digital
            </Link>
            <div className="mt-1 text-xs font-medium uppercase tracking-[0.22em] text-amber-300/70">
              Computer Mastery
            </div>
          </div>

          <div ref={menuRef} className="relative z-[130]">
            {/* examUxBundle && !isLecturerArea: primary student navigation is consolidated into this menu. */}
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls="primary-navigation-panel"
              onClick={() => setIsOpen((open) => !open)}
              className="flex min-h-11 min-w-[5.5rem] items-center justify-center rounded-xl border border-amber-500/30 bg-black/25 px-4 py-3 text-sm font-bold uppercase tracking-[0.18em] text-amber-100 shadow-sm transition hover:border-amber-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              Menu
            </button>

            {isOpen ? (
              <div
                className="fixed inset-0 z-[135] bg-black/55 backdrop-blur-[2px]"
                aria-hidden="true"
              />
            ) : null}
            <div
              id="primary-navigation-panel"
              aria-hidden={!isOpen}
              className={`fixed right-0 top-0 z-[140] h-dvh w-[min(26rem,calc(100vw-1rem))] overflow-y-auto border-l p-4 shadow-2xl transition-all duration-200 ease-out ${
                isLecturerArea
                  ? "border-amber-500/30 bg-[#080501]/95 shadow-black/60 backdrop-blur"
                  : "border-slate-200 bg-white shadow-slate-200/60 dark:border-zinc-800 dark:bg-zinc-900"
              } ${
                isOpen
                  ? "pointer-events-auto translate-x-0 opacity-100"
                  : "pointer-events-none translate-x-full opacity-0"
              }`}
            >
              <div className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-slate-950 px-4 py-4 text-white">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300">
                    {isLecturerArea ? "Lecturer Console" : "Current Learning Path"}
                  </div>
                  <div className="mt-2 text-lg font-bold uppercase">
                    {isLecturerArea ? "Admin Tools" : subjectCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label="Close navigation menu"
                  className="min-h-11 rounded-full border border-amber-300 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-slate-950 shadow-md shadow-black/30 transition hover:scale-105 hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                >
                  Close
                </button>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2">
                  {primaryNavigationItems.map((item) => (
                    <Link
                      key={`mobile-${item.label}`}
                      href={item.href}
                      onClick={closeMenu}
                      aria-current={isActivePath(item.href) ? "page" : undefined}
                      className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                        isLecturerArea
                          ? "border-amber-500/30 bg-black/20 text-amber-100 hover:bg-amber-950/40"
                          : isActivePath(item.href)
                            ? "border-amber-400 bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                      }`}
                    >
                      {item.label}
                      {isLecturerArea && item.label === "Overview" && typeof criticalCount === "number" ? (
                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-black text-red-700">
                          {criticalCount}
                        </span>
                      ) : null}
                    </Link>
                  ))}
                </div>

                {!isLecturerArea ? (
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
                        <div className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                          Learning path lock active: {subjectCode.toUpperCase()}
                        </div>
                      </>
                    ) : (
                      <p className="mt-3 text-sm text-slate-500">
                        No student profile is locked on this device yet. Open student access to continue.
                      </p>
                    )}
                  </div>
                ) : null}

                {hasProfile ? (
                  <button
                    type="button"
                    onClick={() => void clearStudentSession()}
                    disabled={clearingStudent}
                    aria-describedby="logout-student-hint"
                    className="w-full rounded-xl border border-red-300 px-3 py-3 text-center text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/30"
                  >
                    {clearingStudent
                      ? "Logging out student..."
                      : "Log out student"}
                  </button>
                ) : null}
                {hasProfile ? (
                  <p id="logout-student-hint" className="text-[10px] text-slate-500">
                    This clears local lock and server student session for this device.
                  </p>
                ) : null}

                {!isLecturerArea ? (
                  <Link
                    href={{ pathname: "/students", query: { subject: subjectCode } }}
                    onClick={closeMenu}
                    className="block rounded-xl bg-amber-600 px-3 py-3 text-center text-sm font-bold text-white hover:bg-amber-700"
                  >
                    Student Access
                  </Link>
                ) : null}

                <Link
                  href={{ pathname: "/support", query: { subject: subjectCode } }}
                  onClick={closeMenu}
                  className="block rounded-xl border border-slate-300 px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-950"
                >
                  Technical Support (Report Issue)
                </Link>

                <Link
                  href="/teacher-access"
                  onClick={closeMenu}
                  className="block rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-950"
                >
                  Lecturer Access
                </Link>
                {lecturerSessionActive ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void clearLecturerSession()}
                      disabled={clearingLecturer}
                      aria-describedby="logout-lecturer-hint"
                      className="w-full rounded-xl border border-slate-300 px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-950"
                    >
                      {clearingLecturer ? "Logging out lecturer..." : "Log Out Lecturer"}
                    </button>
                    <p id="logout-lecturer-hint" className="text-[10px] text-slate-500">
                      Ends lecturer-access session on this browser.
                    </p>
                  </>
                ) : null}
                {menuError ? (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
                    {menuError}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
      {examUxBundle ? (
        <Suspense fallback={null}>
          <CommandPalette subjectCode={subjectCode} isLecturer={isLecturerArea} />
        </Suspense>
      ) : null}
      {clearingLecturer ? (
        <div
          role="status"
          aria-live="assertive"
          aria-label="Logging out lecturer"
          className="fixed inset-0 z-[260] flex items-center justify-center bg-black/80 px-4 text-center text-white backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-[2rem] border border-amber-400/40 bg-zinc-950 p-7 shadow-2xl shadow-black/50">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-amber-300/30 border-t-amber-300" />
            <div className="mt-5 text-sm font-black uppercase tracking-[0.2em] text-amber-200">
              Logging out lecturer
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Please wait while the lecturer session is closed. The login screen will open next.
            </p>
          </div>
        </div>
      ) : null}
    </nav>
  );
}
