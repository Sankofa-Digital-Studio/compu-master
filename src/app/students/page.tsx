"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import LearnerProgressRibbon from "@/components/LearnerProgressRibbon";
import SingleOpenAccordion from "@/components/SingleOpenAccordion";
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
type ToastTone = "success" | "warning" | "failure";
type ProfileSortField = "lastName" | "firstName";
type ProfileSortDirection = "asc" | "desc";
const studentSubjectCatalog = getSubjectCatalog();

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
    passphraseRequired?: boolean;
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
    passphraseRequired?: boolean;
  };

  if (!response.ok || !data.identity) {
    const err = new Error(data.error ?? "Failed to claim student") as Error & {
      remainingAttempts?: number;
    passphraseRequired?: boolean;
    };
    if (typeof data.remainingAttempts === "number") {
      err.remainingAttempts = data.remainingAttempts;
    }
    throw err;
  }

  return {
    identity: data.identity,
    storageMode: data.storageMode,
    passphraseRequired: data.passphraseRequired,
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

function getProfileCluster(
  identity: StudentIdentity,
  sortField: ProfileSortField = "lastName"
) {
  const primaryName =
    sortField === "lastName"
      ? identity.lastName || identity.firstName
      : identity.firstName || identity.lastName;
  const letter = primaryName.trim().charAt(0).toUpperCase();
  const range = profileClusterRanges.find((item) => letter >= item.start && letter <= item.end);
  return range?.label ?? "Other";
}

function StudentAccessContent() {
  const searchParams = useSearchParams();
  const resolvedRequestedSubject = resolveSubjectCode(searchParams.get("subject"), null);
  const requestedSubject =
    resolvedRequestedSubject === "cat" ||
    resolvedRequestedSubject === "n5" ||
    resolvedRequestedSubject === "n6"
      ? resolvedRequestedSubject
      : readStoredSubjectCode() === "n6"
        ? "n6"
        : "n5";
  const selectedAllocatedNumber = searchParams.get("allocatedNumber") ?? "";
  const hasSelectedLearningPath = Boolean(searchParams.get("subject"));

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
  const [passphraseSetup, setPassphraseSetup] = useState(false);
  const [newPassphrase, setNewPassphrase] = useState("");
  const [confirmPassphrase, setConfirmPassphrase] = useState("");
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [clearingLock, setClearingLock] = useState(false);
  const [continuingLock, setContinuingLock] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [toastMessage, setToastMessage] = useState("");
  const [toastTone, setToastTone] = useState<ToastTone>("success");
  const [openProfileCluster, setOpenProfileCluster] = useState<string | null>(null);
  const [profileQuery, setProfileQuery] = useState("");
  const [profileSortField, setProfileSortField] = useState<ProfileSortField>(
    "lastName"
  );
  const [profileSortDirection, setProfileSortDirection] = useState<ProfileSortDirection>(
    "asc"
  );
  const [profileReportStatus, setProfileReportStatus] = useState<
    "idle" | "sending" | "sent" | "failed"
  >("idle");
  const accessCodeRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);
  useEffect(() => {
    if (!toastMessage) {
      return;
    }
    const timer = window.setTimeout(() => setToastMessage(""), 2000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);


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
    const normalizedQuery = profileQuery.trim().toLocaleLowerCase();
    const students = identities
      .filter((item) => item.subjectCode === subjectCode)
      .filter((identity) =>
        !normalizedQuery ||
        `${identity.firstName} ${identity.lastName}`
          .toLocaleLowerCase()
          .includes(normalizedQuery)
      )
      .sort((left, right) => {
        const primary = left[profileSortField].localeCompare(right[profileSortField]);
        const secondary = `${left.lastName} ${left.firstName}`.localeCompare(
          `${right.lastName} ${right.firstName}`
        );
        const result = primary || secondary;
        return profileSortDirection === "asc" ? result : -result;
      });
    const groups = new Map<string, StudentIdentity[]>();
    [...profileClusterRanges.map((item) => item.label), "Other"].forEach((label) =>
      groups.set(label, [])
    );
    students.forEach((identity) => {
      groups.get(getProfileCluster(identity, profileSortField))?.push(identity);
    });
    return Array.from(groups.entries())
      .map(([label, studentsInCluster]) => ({ label, students: studentsInCluster }))
      .filter((group) => group.students.length > 0);
  }, [identities, profileQuery, profileSortDirection, profileSortField, subjectCode]);
  const selectedSubjectMeta = useMemo(
    () => studentSubjectCatalog.find((subject) => subject.code === subjectCode) ?? null,
    [subjectCode]
  );

  const selectedProfileUsesPassphrase = Boolean(selectedIdentity?.passphraseConfigured);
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

    try {
      const restored = await ensureStudentServerSession();
      if (!restored) {
        throw new Error("session_restore_failed");
      }
      setToastTone("success");
      setToastMessage("Learner session restored. Opening your requested page...");
      await new Promise((resolve) => window.setTimeout(resolve, 280));
      window.location.href = sanitizeStudentNextPath(searchParams.get("next"), lockedSubjectCode);
    } catch {
      const message = "This device still has a local learner lock, but the secure server session could not be restored. Re-select the profile once to rebuild access.";
      setError(message);
      setToastTone("warning");
      setToastMessage("The learner session could not be restored. Follow the guidance below.");
    } finally {
      setContinuingLock(false);
    }
  };
  const handleMissingProfileReport = async () => {
    setProfileReportStatus("sending");
    setError("");

    try {
      const response = await fetch("/api/intervention/missing-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectCode,
          metadata: {
            issueType: "missing_student_profile",
            route: "/students",
            learningPath: subjectCode,
            details:
              "Student reports that their lecturer-created profile is missing from Student Access.",
            timestamp: Date.now(),
          },
        }),
      });

      if (!response.ok) {
        throw new Error("missing_profile_report_failed");
      }

      setProfileReportStatus("sent");
      setToastTone("success");
      setToastMessage("Your missing-profile request was sent to the lecturer.");
    } catch {
      setProfileReportStatus("failed");
      setToastTone("failure");
      setToastMessage("The missing-profile request could not be sent. Please try again.");
    }
  };

  const scrollToAccessCode = () => {
    accessCodeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => accessCodeRef.current?.focus(), 350);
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
      if (claimed.passphraseRequired) {
        setPassphraseSetup(true);
        setToastTone("warning");
        setToastMessage("Create your private passphrase before Student Access can open.");
        return;
      }
      lockIdentity(claimed.identity);
      setToastTone("success");
      setToastMessage("Student access confirmed. Opening your learning space...");
      await new Promise((resolve) => window.setTimeout(resolve, 280));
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

      setToastTone("failure");
      setToastMessage("Student access could not be confirmed. Review the selected profile card.");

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
            ? "Lecturer access is required for this action."
          : message === "pilot_cohort_restricted"
            ? "This student profile is currently not enabled in the active pilot cohort."
          : message === "access_code_required"
            ? "Enter the learner access code provided by the lecturer."
          : message === "invalid_access_code"
            ? selectedIdentity.passphraseConfigured
              ? "Private passphrase does not match this learner profile."
              : "Access code does not match this learner profile."
            : message === "rate_limited"
              ? "Too many attempts. Wait a minute and try again."
              : "Could not verify this student."
      );
    } finally {
      setClaiming(false);
    }
  };

  const handlePassphraseSetup = async () => {
    if (!selectedIdentity || newPassphrase !== confirmPassphrase) {
      setError("Your passphrases do not match.");
      return;
    }
    setClaiming(true);
    try {
      const response = await fetch("/api/intervention/students", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "set_passphrase", subjectCode: selectedIdentity.subjectCode, studentCode: selectedIdentity.studentCode, accessCode, passphrase: newPassphrase, deviceId: readOrCreateDeviceId() }) });
      if (!response.ok) throw new Error((await response.json() as { error?: string }).error ?? "passphrase_setup_failed");
      lockIdentity(selectedIdentity);
      setPassphraseSetup(false);
      setToastTone("success");
      setToastMessage("Private passphrase saved. All other sessions were signed out.");
      redirectAfterStudentLock(selectedIdentity);
    } catch (error) {
      setToastTone("failure");
      setToastMessage("Your private passphrase could not be saved.");
      setError(error instanceof Error && error.message === "passphrase_policy_failed" ? "Use 12 or more characters with letters, numbers, and a symbol." : "Passphrase setup failed. Please try again.");
    } finally { setClaiming(false); }
  };
  return (
    <div id="top" className="sankofa-route-page mx-auto mt-8 max-w-6xl rounded-[2rem] p-4 sm:p-8">
      <div className="sankofa-route-hero mb-8 rounded-3xl border p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-700">
          Welcome
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
          {isStreamFixedByLock
            ? "Your learning path is already locked"
            : hasSelectedLearningPath
              ? "Your learning path is selected"
              : "Start by selecting your learning path"}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-slate-700">
          {isStreamFixedByLock
            ? "This device is linked to one learner profile and one learning path. Continue with the profile already assigned here."
            : "Choose your profile for this learning path. The dashboard will open with the route selected on the readiness map."}
        </p>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr,auto] lg:items-center">
          <div className="rounded-2xl border border-amber-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm dark:border-amber-900/30 dark:bg-zinc-950 dark:text-slate-100">
            Active path:{" "}
            <span className="font-black">
              {selectedSubjectMeta?.title ?? "Subject learning path"}
            </span>
          </div>
          <Link
            href="/"
            className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-black uppercase tracking-[0.12em] text-slate-800 hover:bg-slate-50"
          >
            Return Home
          </Link>
        </div>

        <div className="mt-4 rounded-2xl border border-amber-500/45 bg-[#201608] px-4 py-3 text-sm font-semibold text-amber-100 shadow-sm">
          {isStreamFixedByLock ? (
            <>
              Current device path: <span className="font-black uppercase">{lockedSubjectCode}</span>.
            </>
          ) : hasSelectedLearningPath ? (
            "Selected the wrong learning path? Return Home to choose a different path."
          ) : (
            "Select a path below, then choose the learner profile assigned by the lecturer."
          )}
        </div>

        {!isStreamFixedByLock && !hasSelectedLearningPath ? (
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
        ) : null}

        <div className="mt-8 border-t border-amber-200/80 pt-6">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">
            Profile
          </p>
          <h2 className="mt-2 text-2xl font-black text-slate-950">
            {selectedIdentity
              ? `${formatStudentName(selectedIdentity)} selected`
              : "Select your profile to continue"}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
            {selectedIdentity
              ? "Confirm this profile with the requested credential below. If it is not yours, use Back to profiles to choose again."
              : "Choose the learner profile assigned to you. Once confirmed, this device keeps that identity for the dashboard, active gate, and recovery route."}
          </p>
        </div>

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
                className="relative overflow-hidden rounded-lg bg-green-700 px-3 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {continuingLock ? "Opening..." : "Continue current profile"}
                {continuingLock ? <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-green-300" /> : null}
              </button>
              <button
                type="button"
                onClick={() => {
                  setClearingLock(true);
                  setError("");
                  setToastMessage("");
                  clearServerStudentSession()
                    .then(() => {
                      setToastTone("success");
                      setToastMessage("Student lock cleared. You can choose another profile.");
                    })
                    .catch(() => {
                      setError("Could not clear server lock right now. Local lock will still be cleared.");
                      setToastTone("warning");
                      setToastMessage("The server lock could not be cleared. The local profile was still removed.");
                    })
                    .finally(() => {
                      clearStoredStudentIdentity();
                      setSelectedIdentity(null);
                      setAccessCode("");
                      setVerificationAllocatedNumber("");
                      setVerificationLastName("");
                      setRefreshNonce((current) => current + 1);
                      setClearingLock(false);
                    });
                }}
                disabled={clearingLock || continuingLock}
                className="relative overflow-hidden rounded-lg border border-green-300 px-3 py-2 text-xs font-semibold hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-green-700 dark:hover:bg-green-900/30"
              >
                {clearingLock ? "Clearing..." : "Log out learner"}
                {clearingLock ? <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-green-300" /> : null}
              </button>
            </div>
            <p className="mt-2 text-xs font-medium text-green-800 dark:text-green-200">
              Continue returns to {requestedNextPath}.
            </p>
          </div>
        ) : null}

      </div>

      {storageMode === "memory" ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
          Temporary storage mode is active. Student identity persistence is not yet on durable managed storage.
        </div>
      ) : null}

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

      {error && !selectedIdentity ? (
        <div role="alert" aria-live="assertive" className="mb-6 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-sm font-semibold text-red-900 shadow-sm dark:border-red-800 dark:bg-red-950/20 dark:text-red-200">
          {error}
        </div>
      ) : null}
      {toastMessage ? (
        <div
          role={toastTone === "failure" ? "alert" : "status"}
          aria-live="polite"
          className={`fixed left-1/2 top-24 z-[160] w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border px-5 py-4 text-sm font-semibold shadow-2xl ${toastTone === "success" ? "border-emerald-400/60 bg-[#06281e] text-emerald-100" : toastTone === "warning" ? "border-amber-400/60 bg-[#201608] text-amber-100" : "border-red-400/60 bg-[#2a0d0d] text-red-100"}`}
        >
          {toastMessage}
        </div>
      ) : null}
      {loading ? <div className="mb-6 text-slate-500">Loading student list...</div> : null}

      <div className={`grid gap-8 ${selectedIdentity ? "" : "lg:grid-cols-[1.1fr,0.9fr]"}`}>
        {!selectedIdentity ? (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
            Choose your profile
          </h2>
          <div className="space-y-3">
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
              <label className="text-xs font-bold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-300">
                Search profiles
                <input
                  value={profileQuery}
                  onChange={(event) => setProfileQuery(event.target.value)}
                  placeholder="Search first or last name"
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2" aria-label="Profile sort order">
                <span className="mr-1 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Sort</span>
                <button type="button" onClick={() => setProfileSortField("lastName")} className={`rounded-lg px-3 py-2 text-xs font-bold ${profileSortField === "lastName" ? "bg-amber-500 text-slate-950" : "border border-slate-300 text-slate-700 dark:border-zinc-700 dark:text-slate-200"}`}>Last name</button>
                <button type="button" onClick={() => setProfileSortField("firstName")} className={`rounded-lg px-3 py-2 text-xs font-bold ${profileSortField === "firstName" ? "bg-amber-500 text-slate-950" : "border border-slate-300 text-slate-700 dark:border-zinc-700 dark:text-slate-200"}`}>First name</button>
                <button type="button" onClick={() => setProfileSortDirection((current) => current === "asc" ? "desc" : "asc")} className="rounded-lg border border-amber-400/60 px-3 py-2 text-xs font-black text-amber-800 dark:text-amber-200">{profileSortDirection === "asc" ? "A–Z" : "Z–A"}</button>
              </div>
            </div>
            <SingleOpenAccordion
              openItemId={openProfileCluster}
              onOpenItemChange={setOpenProfileCluster}
              items={profileClusters.map((cluster) => ({
                id: cluster.label,
                label: <>{profileSortField === "lastName" ? "Surname" : "First name"} {cluster.label} Profiles ({cluster.students.length})</>,
                content: (
                  <>
                    {cluster.students.map((identity) => (
                      <button
                        key={`${identity.subjectCode}-${identity.studentCode}`}
                        type="button"
                        onClick={() => {
                          setSelectedIdentity(identity);
                          setAccessCode("");
                          setVerificationAllocatedNumber("");
                          setError("");
                          setOpenProfileCluster(null);
                          setToastTone("success");
                          setToastMessage(`${formatStudentName(identity)} selected. Enter the requested credential.`);
                        }}
                        className="w-full rounded-[1.25rem] border border-slate-200 bg-white px-5 py-5 text-left transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-950"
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
                              {identity.passphraseConfigured ? "Private passphrase required" : "Lecturer access code required"}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </>
                ),
              }))}
            />
            {!profileClusters.length ? (
              <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500 dark:border-zinc-700">
                No saved students for this subject yet. Use the missing-profile report so the lecturer can add the roster entry.
              </div>
            ) : null}
          </div>
        </section>
        ) : null}

        <section className="space-y-8">
          {selectedIdentity ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
                Continue
              </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIdentity(null);
                    setAccessCode("");
                    setVerificationAllocatedNumber("");
                    setVerificationLastName("");
                    setError("");
                    setPassphraseSetup(false);
                  }}
                  className="mb-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-amber-950/20 dark:hover:text-amber-200"
                >
                  <span aria-hidden="true">←</span>
                  Back to profiles
                </button>
                <div className="mb-4 rounded-2xl bg-slate-50 px-4 py-4 dark:bg-zinc-950">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {formatStudentName(selectedIdentity)}
                  </div>
                  <div className="text-sm text-slate-500">
                    {selectedIdentity.subjectCode.toUpperCase()} / {selectedProfileUsesPassphrase ? "Private passphrase required" : "Lecturer code required"}
                  </div>
                </div>
                <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
                  This profile will be used on this device for dashboard, active gate, and recovery drills.
                </p>
                <button
                  type="button"
                  onClick={scrollToAccessCode}
                  className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/60 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900 transition hover:bg-amber-100 dark:bg-amber-950/20 dark:text-amber-200 dark:hover:bg-amber-950/40"
                >
                  {selectedProfileUsesPassphrase ? "Enter saved passphrase" : "Enter lecturer access code"}
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5 animate-bounce">
                    <path d="M5 7.5 10 12.5 15 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {selectedProfileUsesPassphrase ? "Private passphrase" : "Lecturer access code"}
                  <input
                    type={selectedProfileUsesPassphrase && !showPassphrase ? "password" : "text"}
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder={selectedProfileUsesPassphrase ? "Enter your saved passphrase" : "Enter code from lecturer"}
                    ref={accessCodeRef}
                    autoComplete={selectedProfileUsesPassphrase ? "current-password" : "one-time-code"}
                    className={`mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900 ${selectedProfileUsesPassphrase ? "tracking-normal" : "font-mono tracking-[0.12em]"}`}
                  />
                </label>
                {selectedProfileUsesPassphrase ? (
                  <label className="mb-4 flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <input type="checkbox" checked={showPassphrase} onChange={(event) => setShowPassphrase(event.target.checked)} />
                    Show passphrase
                  </label>
                ) : null}
                {error ? (
                  <div role="alert" className="mb-4 rounded-xl border border-red-400/60 bg-[#2a0d0d] px-4 py-3 text-sm font-semibold text-red-100">
                    {error}
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => void handleClaimExisting()}
                  disabled={claiming || !accessCode.trim()}
                  className="relative mt-4 w-full overflow-hidden rounded-xl bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {claiming ? "Opening student access..." : "Open Student Access"}
                  {claiming ? <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-amber-200" /> : null}
                </button>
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
            </div>
          ) : null}

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Profile Not Listed?
            </h2>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
              Students can only continue with lecturer-created profiles. If your correct name is missing, send a profile issue so the lecturer can add the learner record.
            </p>
            <button
              type="button"
              onClick={() => void handleMissingProfileReport()}
              disabled={profileReportStatus === "sending" || profileReportStatus === "sent"}
              className="relative w-full overflow-hidden rounded-xl bg-slate-950 px-5 py-3 text-center text-sm font-black uppercase tracking-[0.14em] text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {profileReportStatus === "sending"
                ? "Sending profile issue..."
                : profileReportStatus === "sent"
                  ? "Profile issue sent"
                  : "Report missing profile"}
              {profileReportStatus === "sending" ? <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-amber-300" /> : null}
            </button>
            {profileReportStatus === "sent" ? (
              <p className="mt-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                The missing-profile issue was logged for lecturer follow-up.
              </p>
            ) : null}
            {profileReportStatus === "failed" ? (
              <p className="mt-3 text-sm font-semibold text-red-700 dark:text-red-300">
                Could not send the profile issue. Use Technical Support from the menu if it fails again.
              </p>
            ) : null}
          </div>

          {lockedStudentCode ? (
            <button
              type="button"
              onClick={() => void handleContinueCurrentLock()}
              disabled={continuingLock || clearingLock}
              className="relative w-full overflow-hidden rounded-xl border border-slate-300 bg-white px-5 py-3 text-center font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
            >
              {continuingLock ? "Opening..." : "Continue to requested learner page"}
              {continuingLock ? <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-amber-300" /> : null}
            </button>
          ) : null}
        </section>
      </div>
      {passphraseSetup ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-labelledby="passphrase-title">
          <div className="sankofa-route-hero w-full max-w-lg rounded-3xl border p-6 shadow-2xl">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-amber-300">Required first-use step</p>
            <h2 id="passphrase-title" className="mt-2 text-2xl font-black text-amber-50">Create your private passphrase</h2>
            <p className="mt-3 text-sm leading-6 text-amber-100/75">Your lecturer code worked once. Create a case-sensitive passphrase with at least 12 characters, letters, numbers, and a symbol. It will sign out all other devices.</p>
            <div className="mt-5 space-y-3">
              <label className="block text-sm font-bold text-amber-100">New passphrase
                <input type={showPassphrase ? "text" : "password"} value={newPassphrase} onChange={(event) => setNewPassphrase(event.target.value)} className="mt-2 w-full rounded-xl border border-amber-400/40 bg-black/35 px-4 py-3 text-amber-50" autoComplete="new-password" />
              </label>
              <label className="block text-sm font-bold text-amber-100">Confirm passphrase
                <input type={showPassphrase ? "text" : "password"} value={confirmPassphrase} onChange={(event) => setConfirmPassphrase(event.target.value)} className="mt-2 w-full rounded-xl border border-amber-400/40 bg-black/35 px-4 py-3 text-amber-50" autoComplete="new-password" />
              </label>
              <label className="flex items-center gap-2 text-sm text-amber-100/80"><input type="checkbox" checked={showPassphrase} onChange={(event) => setShowPassphrase(event.target.checked)} /> Show passphrase</label>
              <button type="button" onClick={() => void handlePassphraseSetup()} disabled={claiming || !newPassphrase || !confirmPassphrase} className="relative w-full overflow-hidden rounded-xl bg-amber-500 px-5 py-3 font-black text-slate-950 disabled:opacity-50">{claiming ? "Saving securely..." : "Save passphrase and continue"}{claiming ? <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 animate-pulse bg-amber-100" /> : null}</button>
            </div>
          </div>
        </div>
      ) : null}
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
