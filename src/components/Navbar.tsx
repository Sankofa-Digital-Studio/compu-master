"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { resolveSubjectCode } from "@/lib/interventionCatalog";
import { getNavigationGuide } from "@/lib/navigationGuide";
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

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const subjectCode =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const [isOpen, setIsOpen] = useState(false);
  const [clearingStudent, setClearingStudent] = useState(false);
  const [clearingTeacher, setClearingTeacher] = useState(false);
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [isInstallReady, setIsInstallReady] = useState(false);
  const [menuError, setMenuError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [showHotkeys, setShowHotkeys] = useState(false);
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
    function onHotkey(event: KeyboardEvent) {
      if (event.key === "?" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        setShowHotkeys((current) => !current);
      }
    }
    window.addEventListener("keydown", onHotkey);
    return () => window.removeEventListener("keydown", onHotkey);
  }, []);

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

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPromptEvent(event as BeforeInstallPromptEvent);
      setIsInstallReady(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const closeMenu = () => setIsOpen(false);
  const hasProfile = Boolean(studentCode);
  const guide = getNavigationGuide(pathname);
  const examUxBundle = isExamUxBundleEnabled();
  const isActivePath = (href: string) => {
    const normalized = href.split("?")[0].split("#")[0];
    return normalized === "/" ? pathname === "/" : pathname.startsWith(normalized);
  };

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

  const clearTeacherSession = async () => {
    if (!window.confirm("Log out lecturer access on this device?")) {
      return;
    }
    setMenuError("");
    setClearingTeacher(true);
    try {
      await fetch("/api/teacher-access/session", { method: "DELETE" });
      closeMenu();
      window.location.href = "/teacher-access";
    } catch {
      setMenuError("Lecturer session could not be cleared right now.");
      setClearingTeacher(false);
    }
  };

  const installAsApp = async () => {
    if (!installPromptEvent) {
      setMenuError("Install prompt is not available yet on this browser.");
      return;
    }

    setMenuError("");
    await installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice;
    if (choice.outcome === "accepted") {
      setIsInstallReady(false);
      setInstallPromptEvent(null);
    }
  };

  const copyValue = async (label: string, value: string) => {
    if (!value) {
      setMenuError(`${label} is not available to copy.`);
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(`${label} copied.`);
      window.setTimeout(() => setCopyMessage(""), 1800);
    } catch {
      setMenuError(`Could not copy ${label.toLowerCase()} right now.`);
    }
  };

  return (
    <nav className="relative z-[120] isolate border-b border-amber-100 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-16 items-center justify-between gap-4 py-3">
          <div className="min-w-0 flex-1">
            <Link
              href="/"
              className="text-xl font-black tracking-tight text-slate-900 dark:text-white"
              onClick={closeMenu}
            >
              Sankofa Digital
            </Link>
            <div className="mt-1 text-xs font-medium uppercase tracking-[0.22em] text-slate-400">
              Computer Mastery
            </div>
          </div>

          {examUxBundle ? (
            <div className="hidden md:flex items-center gap-2">
              {(isLecturerArea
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
                    { label: "N5 Gates", href: "/n5-gates" },
                    { label: "Recovery", href: `/practice?subject=${subjectCode}` },
                    {
                      label: "Support (assigned)",
                      href: `/practice/support?subject=${subjectCode}&mode=support`,
                    },
                    {
                      label: "Resources (reading)",
                      href: `/practice/support?subject=${subjectCode}&mode=resources`,
                    },
                  ]
              ).map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={isActivePath(item.href) ? "page" : undefined}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-700 hover:bg-slate-50"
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
          ) : null}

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
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="rounded-full bg-amber-200/30 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-200">
                    Recovery = drills
                  </span>
                  <span className="rounded-full bg-amber-200/30 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-200">
                    Support = assigned
                  </span>
                  <span className="rounded-full bg-amber-200/30 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-200">
                    Resources = reading
                  </span>
                </div>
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
                    href="/n5-gates"
                    onClick={closeMenu}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    N5 Online Gate Library
                  </Link>
                  <Link
                    href={{ pathname: "/practice", query: { subject: subjectCode } }}
                    onClick={closeMenu}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Recovery
                  </Link>
                  <Link
                    href={{
                      pathname: "/practice/support",
                      query: { subject: subjectCode, mode: "support" },
                    }}
                    onClick={closeMenu}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Support (assigned)
                  </Link>
                  <Link
                    href={{
                      pathname: "/practice/support",
                      query: { subject: subjectCode, mode: "resources" },
                    }}
                    onClick={closeMenu}
                    className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:text-slate-200 dark:hover:bg-zinc-950"
                  >
                    Resources (reading)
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
                      <div className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                        Stream lock active: {subjectCode.toUpperCase()}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void copyValue("Student code", studentCode)}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
                        >
                          Copy student code
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyValue("Access number", allocatedNumber)}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
                        >
                          Copy access number
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      No student profile is locked on this device yet. Open student access to continue.
                    </p>
                  )}
                </div>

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
                  Find My Profile
                </Link>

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
                <button
                  type="button"
                  onClick={() => void installAsApp()}
                  disabled={!isInstallReady}
                  className="w-full rounded-xl border border-emerald-300 px-3 py-3 text-center text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/30"
                >
                  {isInstallReady ? "Install App (Browser)" : "Install App (Not Ready)"}
                </button>
                <button
                  type="button"
                  onClick={() => void clearTeacherSession()}
                  disabled={clearingTeacher}
                  aria-describedby="logout-lecturer-hint"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-950"
                >
                  {clearingTeacher ? "Logging out lecturer..." : "Log Out Lecturer"}
                </button>
                <p id="logout-lecturer-hint" className="text-[10px] text-slate-500">
                  Ends teacher-access session on this browser.
                </p>
                <button
                  type="button"
                  onClick={() => setShowHotkeys(true)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-950"
                >
                  Keyboard Shortcuts
                </button>
                {menuError ? (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
                    {menuError}
                  </div>
                ) : null}
                {copyMessage ? (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-200">
                    {copyMessage}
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
      {showHotkeys ? (
        <div
          className="fixed inset-0 z-[220] bg-black/50 p-4"
          onClick={() => setShowHotkeys(false)}
        >
          <div
            className="mx-auto mt-20 max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
              Keyboard Shortcuts
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              <li><strong>Ctrl/Cmd + K</strong>: Open quick actions</li>
              <li><strong>?</strong>: Toggle this shortcuts panel</li>
              <li><strong>Esc</strong>: Close menu/panels</li>
            </ul>
            <button
              type="button"
              onClick={() => setShowHotkeys(false)}
              className="mt-4 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </nav>
  );
}
