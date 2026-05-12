"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import LearnerProgressRibbon from "@/components/LearnerProgressRibbon";
import {
  getSubjectCatalog,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import type { SubjectCode } from "@/lib/interventionAttempt";
import type { StudentIdentity } from "@/lib/studentIdentity";
import {
  clearStoredStudentIdentity,
  ensureStudentServerSession,
  readOrCreateDeviceId,
  readStoredAllocatedNumber,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCode,
  sanitizeStudentNextPath,
  writeStoredAllocatedNumber,
  writeStoredStudentCode,
  writeStoredStudentName,
  writeStoredSubjectCode,
} from "@/lib/studentSession";

type StorageMode = "file" | "memory";
const studentSubjectCatalog = getSubjectCatalog().filter(
  (subject) => subject.code === "n5" || subject.code === "n6"
);

async function fetchStudents(subjectCode?: SubjectCode) {
  const url = subjectCode
    ? `/api/intervention/students?subjectCode=${encodeURIComponent(subjectCode)}`
    : "/api/intervention/students";
  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    throw new Error("Failed to load students");
  }

  return (await response.json()) as {
    identities: StudentIdentity[];
    storageMode?: StorageMode;
  };
}

async function claimStudent(payload: {
  subjectCode: SubjectCode;
  allocatedNumber: string;
  accessCode?: string;
  firstName?: string;
  lastName?: string;
  studentCode?: string;
  deviceId: string;
  verificationLastName?: string;
  verificationAllocatedNumber?: string;
  lecturerOverride?: boolean;
}) {
  const response = await fetch("/api/intervention/students", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as {
    error?: string;
    identity?: StudentIdentity;
    storageMode?: StorageMode;
    remainingAttempts?: number;
  };

  if (!response.ok || !data.identity) {
    const err = new Error(data.error ?? "Failed to claim student") as Error & {
      remainingAttempts?: number;
    };
    if (typeof data.remainingAttempts === "number") {
      err.remainingAttempts = data.remainingAttempts;
    }
    throw err;
  }

  return {
    identity: data.identity,
    storageMode: data.storageMode,
  };
}

async function clearServerStudentSession() {
  const response = await fetch("/api/intervention/student-session", {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Failed to clear student session");
  }
}

async function fetchTeacherAccessStatus() {
  const response = await fetch("/api/teacher-access/session", { cache: "no-store" });
  if (!response.ok) {
    return false;
  }
  const data = (await response.json()) as { active?: boolean };
  return data.active === true;
}

function formatStudentName(identity: Pick<StudentIdentity, "firstName" | "lastName">) {
  return [identity.firstName, identity.lastName].filter(Boolean).join(" ").trim();
}

const profileClusterRanges = [
  { label: "A-D", start: "A", end: "D" },
  { label: "E-H", start: "E", end: "H" },
  { label: "I-L", start: "I", end: "L" },
  { label: "M-P", start: "M", end: "P" },
  { label: "Q-T", start: "Q", end: "T" },
  { label: "U-Z", start: "U", end: "Z" },
];

function getProfileCluster(identity: StudentIdentity) {
  const letter = (identity.lastName || identity.firstName || "").trim().charAt(0).toUpperCase();
  const range = profileClusterRanges.find((item) => letter >= item.start && letter <= item.end);
  return range?.label ?? "Other";
}

function StudentAccessContent() {
  const searchParams = useSearchParams();
  const resolvedRequestedSubject = resolveSubjectCode(searchParams.get("subject"), null);
  const requestedSubject =
    resolvedRequestedSubject === "n5" || resolvedRequestedSubject === "n6"
      ? resolvedRequestedSubject
      : readStoredSubjectCode() === "n6"
        ? "n6"
        : "n5";
  const isCatLockedRequest = resolvedRequestedSubject === "cat";
  const selectedAllocatedNumber = searchParams.get("allocatedNumber") ?? "";

  const [subjectCode, setSubjectCode] = useState<SubjectCode>(requestedSubject);
  const [identities, setIdentities] = useState<StudentIdentity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [storageMode, setStorageMode] = useState<StorageMode | null>(null);
  const [selectedIdentity, setSelectedIdentity] = useState<StudentIdentity | null>(null);
  const [accessCode, setAccessCode] = useState("");
  const [verificationLastName, setVerificationLastName] = useState("");
  const [verificationAllocatedNumber, setVerificationAllocatedNumber] = useState(
    selectedAllocatedNumber
  );
  const [claiming, setClaiming] = useState(false);
  const [overrideClaiming, setOverrideClaiming] = useState(false);
  const [clearingLock, setClearingLock] = useState(false);
  const [continuingLock, setContinuingLock] = useState(false);
  const [lecturerAccessActive, setLecturerAccessActive] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [toastMessage, setToastMessage] = useState("");
  const alertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);

  useEffect(() => {
    let cancelled = false;
    void fetchTeacherAccessStatus().then((active) => {
      if (!cancelled) {
        setLecturerAccessActive(active);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!error || !alertRef.current) {
      return;
    }
    alertRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");

    fetchStudents(subjectCode)
      .then((payload) => {
        if (cancelled) {
          return;
        }

        setIdentities(payload.identities);
        setStorageMode(payload.storageMode ?? null);
        if (selectedAllocatedNumber) {
          const match =
            payload.identities.find(
              (item) => item.allocatedNumber === selectedAllocatedNumber
            ) ?? null;
          setSelectedIdentity(match);
          if (match) {
            setVerificationAllocatedNumber("");
          }
        } else {
          setSelectedIdentity(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not load the student list.");
          setIdentities([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refreshNonce, selectedAllocatedNumber, subjectCode]);

  const profileClusters = useMemo(() => {
    const students = identities
      .filter((item) => item.subjectCode === subjectCode)
      .sort((left, right) =>
        `${left.lastName} ${left.firstName}`.localeCompare(`${right.lastName} ${right.firstName}`)
      );
    const groups = new Map<string, StudentIdentity[]>();
    [...profileClusterRanges.map((item) => item.label), "Other"].forEach((label) =>
      groups.set(label, [])
    );
    students.forEach((identity) => {
      groups.get(getProfileCluster(identity))?.push(identity);
    });
    return Array.from(groups.entries())
      .map(([label, studentsInCluster]) => ({ label, students: studentsInCluster }))
      .filter((group) => group.students.length > 0);
  }, [identities, subjectCode]);
  const selectedSubjectMeta = useMemo(
    () => studentSubjectCatalog.find((subject) => subject.code === subjectCode) ?? null,
    [subjectCode]
  );

  const lockedStudentCode = readStoredStudentCode();
  const lockedStudentName = readStoredStudentName();
  const lockedAllocatedNumber = readStoredAllocatedNumber();
  const lockedSubjectCode = readStoredSubjectCode();
  const isStreamFixedByLock = Boolean(lockedStudentCode);
  const requestedNextPath = sanitizeStudentNextPath(
    searchParams.get("next"),
    lockedStudentCode ? lockedSubjectCode : subjectCode
  );

  const lockIdentity = (identity: StudentIdentity) => {
    writeStoredStudentCode(identity.studentCode);
    writeStoredSubjectCode(identity.subjectCode);
    writeStoredStudentName(formatStudentName(identity));
    writeStoredAllocatedNumber(identity.allocatedNumber);
  };

  const redirectAfterStudentLock = (identity: StudentIdentity) => {
    window.location.href = sanitizeStudentNextPath(
      searchParams.get("next"),
      identity.subjectCode
    );
  };

  const handleContinueCurrentLock = async () => {
    if (!lockedStudentCode) {
      return;
    }

    setContinuingLock(true);
    setError("");
    setToastMessage("");

    const restored = await ensureStudentServerSession();
    if (restored) {
      window.location.href = sanitizeStudentNextPath(
        searchParams.get("next"),
        lockedSubjectCode
      );
      return;
    }

    setContinuingLock(false);
    setError(
      "This device still has a local learner lock, but the secure server session could not be restored. Re-select the profile once to rebuild access."
    );
  };

  const handleClaimExisting = async () => {
    if (!selectedIdentity) {
      return;
    }

    setClaiming(true);
    setError("");

    try {
      const claimed = await claimStudent({
        subjectCode: selectedIdentity.subjectCode,
        allocatedNumber: selectedIdentity.allocatedNumber,
        accessCode,
        studentCode: selectedIdentity.studentCode,
        deviceId: readOrCreateDeviceId(),
        verificationLastName,
        verificationAllocatedNumber: verificationAllocatedNumber || accessCode,
      });
      lockIdentity(claimed.identity);
      redirectAfterStudentLock(claimed.identity);
    } catch (claimError) {
      const message =
        claimError instanceof Error ? claimError.message : "Could not verify student";
      const remainingAttempts =
        claimError instanceof Error &&
        "remainingAttempts" in claimError &&
        typeof (claimError as Error & { remainingAttempts?: number }).remainingAttempts ===
          "number"
          ? (claimError as Error & { remainingAttempts?: number }).remainingAttempts
          : null;

      if (message === "device_profile_mismatch") {
        const warning = `This device is locked to another student profile. Switching profiles is not allowed. ${
          remainingAttempts === 1
            ? "One more attempt will revoke device access."
            : "Further attempts may revoke access."
        }`;
        setError(warning);
        return;
      }

      if (message === "device_access_revoked") {
        const revokeMessage =
          "This device access has been revoked due to repeated profile mismatch attempts. Contact the lecturer to reset access.";
        setError(revokeMessage);
        return;
      }

      setError(
        message === "verification_required"
          ? "This student was used on another device. Enter the surname and allocated number to verify."
          : message === "teacher_access_required"
            ? "Teacher PIN access is required before lecturer override can be used."
          : message === "pilot_cohort_restricted"
            ? "This student profile is currently not enabled in the active pilot cohort."
          : message === "access_code_required"
            ? "Enter the learner access code provided by the lecturer."
          : message === "invalid_access_code"
            ? "Access code does not match this learner profile."
            : message === "rate_limited"
              ? "Too many attempts. Wait a minute and try again."
              : "Could not verify this student."
      );
    } finally {
      setClaiming(false);
    }
  };

  const handleLecturerOverride = async () => {
    if (!selectedIdentity) {
      return;
    }

    setOverrideClaiming(true);
    setError("");

    try {
      const claimed = await claimStudent({
        subjectCode: selectedIdentity.subjectCode,
        allocatedNumber: selectedIdentity.allocatedNumber,
        deviceId: readOrCreateDeviceId(),
        lecturerOverride: true,
      });
      lockIdentity(claimed.identity);
      redirectAfterStudentLock(claimed.identity);
    } catch (claimError) {
      const message =
        claimError instanceof Error ? claimError.message : "Could not apply lecturer override";
      setError(
        message === "teacher_access_required"
          ? "Open Teacher Access first, then use Lecturer Override."
          : message === "rate_limited"
            ? "Too many attempts. Wait a minute and try again."
            : "Could not apply lecturer override."
      );
    } finally {
      setOverrideClaiming(false);
    }
  };

  return (
    <div id="top" className="mx-auto mt-8 max-w-6xl p-4 sm:p-8">
      <div className="mb-6 rounded-3xl border border-amber-200 bg-[linear-gradient(120deg,#fff7ed_0%,#fffbeb_45%,#f8fafc_100%)] p-6 shadow-sm dark:border-amber-900/40 dark:bg-zinc-900">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-700 dark:text-amber-300">
          Welcome to student access
        </p>
        <h2 className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
          {isStreamFixedByLock ? "Your stream is already locked" : "Start by selecting your stream"}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {isStreamFixedByLock
            ? "This device is locked to one learner profile and stream. Continue with that stream."
            : "Your selected stream controls the learner profiles and gates shown on this screen."}
        </p>
        <div className="mt-4 rounded-2xl border border-amber-200 bg-white/80 px-4 py-3 text-sm font-semibold text-slate-800 dark:border-amber-900/30 dark:bg-zinc-950 dark:text-slate-100">
          Active stream:{" "}
          <span className="font-black uppercase">
            {selectedSubjectMeta?.code ?? subjectCode}
          </span>{" "}
          - {selectedSubjectMeta?.title ?? "Subject stream"}
        </div>
        {isStreamFixedByLock ? (
          <div className="mt-4 rounded-2xl border border-slate-300 bg-white/80 px-4 py-3 text-xs font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-300">
            Stream is fixed to <span className="font-black uppercase">{lockedSubjectCode}</span>{" "}
            while this learner profile is locked on the device.
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            {studentSubjectCatalog.map((subject) => (
              <button
                key={subject.code}
                type="button"
                onClick={() => setSubjectCode(subject.code)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  subjectCode === subject.code
                    ? "bg-amber-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-300 dark:hover:bg-zinc-800"
                }`}
              >
                {subject.title}
              </button>
            ))}
          </div>
        )}
        {isCatLockedRequest ? (
          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
            CAT student access is temporarily locked. Please ask the lecturer to assign N5 or N6 stream access.
          </div>
        ) : null}
      </div>

      <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-amber-600">
          Student Access
        </p>
        <h1 className="mb-4 text-3xl font-bold text-slate-900 dark:text-white">
          Select your profile to continue
        </h1>
        <p className="max-w-3xl text-slate-600 dark:text-slate-400">
          Choose the correct learner profile for this stream. Once selected, the device keeps that identity for the student workflow.
        </p>

        {lockedStudentCode ? (
          <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-900 dark:border-green-800 dark:bg-green-950/20 dark:text-green-200">
            <div>
              Current device lock: <strong>{lockedStudentName || lockedStudentCode}</strong>
              {lockedAllocatedNumber ? ` (${lockedAllocatedNumber})` : ""}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleContinueCurrentLock}
                disabled={continuingLock || clearingLock}
                className="rounded-lg bg-green-700 px-3 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {continuingLock ? "Opening..." : "Continue current profile"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setClearingLock(true);
                  setError("");
                  setToastMessage("");
                  clearServerStudentSession()
                    .catch(() => {
                      setError("Could not clear server lock right now. Local lock will still be cleared.");
                    })
                    .finally(() => {
                      clearStoredStudentIdentity();
                      setSelectedIdentity(null);
                      setAccessCode("");
                      setVerificationAllocatedNumber("");
                      setVerificationLastName("");
                      setToastMessage("Student lock cleared. You can now select a profile.");
                      setRefreshNonce((current) => current + 1);
                      setClearingLock(false);
                    });
                }}
                disabled={clearingLock || continuingLock}
                className="rounded-lg border border-green-300 px-3 py-2 text-xs font-semibold hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-green-700 dark:hover:bg-green-900/30"
              >
                {clearingLock ? "Clearing..." : "Log out student"}
              </button>
            </div>
            <p className="mt-2 text-xs font-medium text-green-800 dark:text-green-200">
              Continue returns to {requestedNextPath}.
            </p>
          </div>
        ) : null}

        {storageMode === "memory" ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            Temporary storage mode is active. Student identity persistence is not yet on durable managed storage.
          </div>
        ) : null}
      </div>

      <LearnerProgressRibbon
        items={[
          {
            label: "Profile locked",
            state: lockedStudentCode ? "completed" : selectedIdentity ? "active" : "active",
          },
          { label: "Active gate", state: "pending" },
          { label: "Recovery", state: "pending" },
          { label: "Next release", state: "pending" },
        ]}
      />

      {error ? (
        <div
          ref={alertRef}
          role="alert"
          aria-live="assertive"
          className="mb-6 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-sm font-semibold text-red-900 shadow-sm dark:border-red-800 dark:bg-red-950/20 dark:text-red-200"
        >
          {error}
        </div>
      ) : null}
      {toastMessage ? (
        <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-900 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-200">
          {toastMessage}
        </div>
      ) : null}
      {loading ? <div className="mb-6 text-slate-500">Loading student list...</div> : null}

      <div className="grid gap-8 lg:grid-cols-[1.1fr,0.9fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
            Choose your profile
          </h2>
          <div className="space-y-3">
            {profileClusters.map((cluster, index) => (
              <details
                key={cluster.label}
                open={
                  index === 0 ||
                  cluster.students.some((item) => item.studentCode === selectedIdentity?.studentCode)
                }
                className="rounded-2xl border border-slate-200 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <summary className="cursor-pointer list-none px-4 py-3 text-sm font-black uppercase tracking-[0.16em] text-slate-700 dark:text-slate-200">
                  {cluster.label} Profiles ({cluster.students.length})
                </summary>
                <div className="space-y-3 px-3 pb-3">
                  {cluster.students.map((identity) => (
                    <button
                      key={`${identity.subjectCode}-${identity.studentCode}`}
                      type="button"
                      onClick={() => {
                        setSelectedIdentity(identity);
                        setAccessCode("");
                        setVerificationAllocatedNumber("");
                      }}
                      className={`w-full rounded-[1.25rem] border bg-white px-5 py-5 text-left transition-colors dark:bg-zinc-900 ${
                        selectedIdentity?.studentCode === identity.studentCode
                          ? "border-amber-500 bg-amber-50 shadow-sm dark:border-amber-400 dark:bg-amber-950/20"
                          : "border-slate-200 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-950"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <div className="text-lg font-semibold text-slate-900 dark:text-white">
                            {formatStudentName(identity)}
                          </div>
                          <div className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                            Learner access
                          </div>
                          <div className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                            Private code required
                          </div>
                        </div>
                        {selectedIdentity?.studentCode === identity.studentCode ? (
                          <span className="rounded-full bg-amber-600 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white">
                            Selected
                          </span>
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              </details>
            ))}

            {!profileClusters.length ? (
              <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500 dark:border-zinc-700">
                No saved students for this subject yet. Ask the lecturer to add the roster entry in teacher control.
              </div>
            ) : null}
          </div>
        </section>

        <section className="space-y-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Continue
            </h2>
            {selectedIdentity ? (
              <>
                <div className="mb-4 rounded-2xl bg-slate-50 px-4 py-4 dark:bg-zinc-950">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {formatStudentName(selectedIdentity)}
                  </div>
                  <div className="text-sm text-slate-500">
                    {selectedIdentity.subjectCode.toUpperCase()} / Access code required
                  </div>
                </div>
                <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
                  This profile will be used on this device for dashboard, active gate, and recovery drills.
                </p>
                <label className="mb-4 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Learner access code
                  <input
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Enter code from lecturer"
                    autoComplete="one-time-code"
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono tracking-[0.12em] dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void handleClaimExisting()}
                  disabled={claiming || !accessCode.trim()}
                  className="mt-4 w-full rounded-xl bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {claiming ? "Opening student access..." : "Open Student Access"}
                </button>
                {lecturerAccessActive ? (
                  <button
                    type="button"
                    onClick={() => void handleLecturerOverride()}
                    disabled={overrideClaiming}
                    className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-5 py-3 font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
                  >
                    {overrideClaiming
                      ? "Applying lecturer override..."
                      : "Lecturer Override (Owner Access)"}
                  </button>
                ) : (
                  <Link
                    href={`/teacher-access?next=${encodeURIComponent(`/students?subject=${subjectCode}`)}`}
                    className="mt-3 block w-full rounded-xl border border-dashed border-slate-300 px-5 py-3 text-center text-xs font-bold uppercase tracking-[0.16em] text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
                  >
                    Open Teacher Access
                  </Link>
                )}
                <details className="mt-4 rounded-2xl border border-slate-200 px-4 py-4 dark:border-zinc-800">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Used another device?
                  </summary>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                    Only use this if the app asks for verification after selecting the profile.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <input
                      value={verificationLastName}
                      onChange={(e) => setVerificationLastName(e.target.value)}
                      placeholder="Surname for verification"
                      className="rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
                    />
                    <input
                      value={verificationAllocatedNumber}
                      onChange={(e) => setVerificationAllocatedNumber(e.target.value)}
                      placeholder="Access code"
                      className="rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </div>
                </details>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Select a profile from the roster first.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Profile Not Listed?
            </h2>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
              Students can only continue with lecturer-created profiles. If the correct name is missing, ask the lecturer to open teacher control and add the learner first.
            </p>
            <Link
              href="/teacher-access?next=/admin"
              className="block w-full rounded-xl border border-dashed border-slate-300 px-5 py-3 text-center font-bold text-slate-900 hover:bg-slate-50 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-800"
            >
              Lecturer Access For Roster Setup
            </Link>
          </div>

          {lockedStudentCode ? (
            <Link
              href={requestedNextPath}
              className="block rounded-xl border border-slate-300 bg-white px-5 py-3 text-center font-semibold text-slate-900 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
            >
              Continue to requested learner page
            </Link>
          ) : null}
        </section>
      </div>
      <a
        href="#top"
        className="fixed bottom-4 right-4 rounded-full bg-slate-950 px-4 py-3 text-xs font-black uppercase tracking-[0.14em] text-white shadow-lg hover:bg-slate-800"
      >
        Back To Top
      </a>
    </div>
  );
}

export default function StudentsPage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-12 max-w-4xl p-6 text-slate-500">Loading student access...</div>}>
      <StudentAccessContent />
    </Suspense>
  );
}
