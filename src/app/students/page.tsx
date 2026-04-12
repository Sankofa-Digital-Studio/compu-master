"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  getSubjectCatalog,
  resolveSubjectCode,
} from "@/lib/interventionCatalog";
import type { SubjectCode } from "@/lib/interventionAttempt";
import type { StudentIdentity } from "@/lib/studentIdentity";
import {
  clearStoredStudentIdentity,
  readOrCreateDeviceId,
  readStoredAllocatedNumber,
  readStoredStudentCode,
  readStoredStudentName,
  readStoredSubjectCode,
  writeStoredAllocatedNumber,
  writeStoredStudentCode,
  writeStoredStudentName,
  writeStoredSubjectCode,
} from "@/lib/studentSession";

type StorageMode = "file" | "memory";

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
  firstName?: string;
  lastName?: string;
  deviceId: string;
  verificationLastName?: string;
  verificationAllocatedNumber?: string;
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
  };

  if (!response.ok || !data.identity) {
    throw new Error(data.error ?? "Failed to claim student");
  }

  return {
    identity: data.identity,
    storageMode: data.storageMode,
  };
}

function StudentAccessContent() {
  const searchParams = useSearchParams();
  const requestedSubject =
    resolveSubjectCode(searchParams.get("subject"), null) ?? readStoredSubjectCode();
  const selectedAllocatedNumber = searchParams.get("allocatedNumber") ?? "";

  const [subjectCode, setSubjectCode] = useState<SubjectCode>(requestedSubject);
  const [identities, setIdentities] = useState<StudentIdentity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [storageMode, setStorageMode] = useState<StorageMode | null>(null);
  const [selectedIdentity, setSelectedIdentity] = useState<StudentIdentity | null>(null);
  const [verificationLastName, setVerificationLastName] = useState("");
  const [verificationAllocatedNumber, setVerificationAllocatedNumber] = useState(
    selectedAllocatedNumber
  );
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [allocatedNumber, setAllocatedNumber] = useState("");
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    writeStoredSubjectCode(subjectCode);
  }, [subjectCode]);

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
            setVerificationAllocatedNumber(match.allocatedNumber);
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
  }, [selectedAllocatedNumber, subjectCode]);

  const grouped = useMemo(() => {
    return getSubjectCatalog().map((subject) => ({
      subject,
      students: identities.filter((item) => item.subjectCode === subject.code),
    }));
  }, [identities]);

  const lockedStudentCode = readStoredStudentCode();
  const lockedStudentName = readStoredStudentName();
  const lockedAllocatedNumber = readStoredAllocatedNumber();

  const lockIdentity = (identity: StudentIdentity) => {
    writeStoredStudentCode(identity.studentCode);
    writeStoredSubjectCode(identity.subjectCode);
    writeStoredStudentName(`${identity.firstName} ${identity.lastName}`);
    writeStoredAllocatedNumber(identity.allocatedNumber);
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
        deviceId: readOrCreateDeviceId(),
        verificationLastName,
        verificationAllocatedNumber,
      });
      lockIdentity(claimed.identity);
      window.location.href = `/dashboard?subject=${claimed.identity.subjectCode}`;
    } catch (claimError) {
      const message =
        claimError instanceof Error ? claimError.message : "Could not verify student";
      setError(
        message === "verification_required"
          ? "This student was used on another device. Enter the surname and allocated number to verify."
          : "Could not verify this student."
      );
    } finally {
      setClaiming(false);
    }
  };

  const handleRegister = async () => {
    setClaiming(true);
    setError("");

    try {
      const claimed = await claimStudent({
        subjectCode,
        allocatedNumber,
        firstName,
        lastName,
        deviceId: readOrCreateDeviceId(),
      });
      lockIdentity(claimed.identity);
      window.location.href = `/dashboard?subject=${claimed.identity.subjectCode}`;
    } catch (claimError) {
      const message =
        claimError instanceof Error ? claimError.message : "Could not save student";
      setError(
        message === "registration_fields_required"
          ? "Enter name, surname, and allocated number before saving."
          : "Could not save this student identity."
      );
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="mx-auto mt-8 max-w-6xl p-4 sm:p-8">
      <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-amber-600">
          Student Access
        </p>
        <h1 className="mb-4 text-3xl font-bold text-slate-900 dark:text-white">
          Select your subject and lock your identity
        </h1>
        <p className="max-w-3xl text-slate-600 dark:text-slate-400">
          Students should not browse other identities. Once a name is claimed on this device,
          the system stores that identity locally and verifies it again if the student changes devices.
        </p>

        {lockedStudentCode ? (
          <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-900 dark:border-green-800 dark:bg-green-950/20 dark:text-green-200">
            Current device lock: <strong>{lockedStudentName || lockedStudentCode}</strong>
            {lockedAllocatedNumber ? ` (${lockedAllocatedNumber})` : ""}
            <button
              type="button"
              onClick={() => {
                clearStoredStudentIdentity();
                window.location.reload();
              }}
              className="ml-4 rounded-lg border border-green-300 px-3 py-1 text-xs font-semibold hover:bg-green-100 dark:border-green-700 dark:hover:bg-green-900/30"
            >
              Clear local lock
            </button>
          </div>
        ) : null}

        {storageMode === "memory" ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
            Temporary storage mode is active. Student identity persistence is not yet on durable managed storage.
          </div>
        ) : null}
      </div>

      <div className="mb-8 flex flex-wrap gap-3">
        {getSubjectCatalog().map((subject) => (
          <button
            key={subject.code}
            type="button"
            onClick={() => setSubjectCode(subject.code)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              subjectCode === subject.code
                ? "bg-amber-600 text-white"
                : "bg-white text-slate-700 border border-slate-200 dark:bg-zinc-900 dark:text-slate-300 dark:border-zinc-700"
            }`}
          >
            {subject.title}
          </button>
        ))}
      </div>

      {error ? <div className="mb-6 text-red-600">{error}</div> : null}
      {loading ? <div className="mb-6 text-slate-500">Loading student list...</div> : null}

      <div className="grid gap-8 lg:grid-cols-[1.1fr,0.9fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
            Students in {subjectCode.toUpperCase()}
          </h2>
          <div className="space-y-3">
            {grouped
              .find((group) => group.subject.code === subjectCode)
              ?.students.map((identity) => (
                <button
                  key={`${identity.subjectCode}-${identity.studentCode}`}
                  type="button"
                  onClick={() => {
                    setSelectedIdentity(identity);
                    setVerificationAllocatedNumber(identity.allocatedNumber);
                  }}
                  className={`w-full rounded-2xl border px-4 py-4 text-left transition-colors ${
                    selectedIdentity?.studentCode === identity.studentCode
                      ? "border-amber-500 bg-amber-50 dark:border-amber-400 dark:bg-amber-950/20"
                      : "border-slate-200 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-950"
                  }`}
                >
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {identity.firstName} {identity.lastName}
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    Allocated number: {identity.allocatedNumber}
                  </div>
                </button>
              ))}

            {!grouped.find((group) => group.subject.code === subjectCode)?.students.length ? (
              <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500 dark:border-zinc-700">
                No saved students for this subject yet. Use the manual registration form to create the first identity.
              </div>
            ) : null}
          </div>
        </section>

        <section className="space-y-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Continue as selected student
            </h2>
            {selectedIdentity ? (
              <>
                <div className="mb-4 rounded-2xl bg-slate-50 px-4 py-4 dark:bg-zinc-950">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {selectedIdentity.firstName} {selectedIdentity.lastName}
                  </div>
                  <div className="text-sm text-slate-500">
                    {selectedIdentity.subjectCode.toUpperCase()} / {selectedIdentity.allocatedNumber}
                  </div>
                </div>
                <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
                  If this student has changed devices, verify with surname and allocated number before the system re-locks the identity on this device.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    value={verificationLastName}
                    onChange={(e) => setVerificationLastName(e.target.value)}
                    placeholder="Surname for verification"
                    className="rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
                  />
                  <input
                    value={verificationAllocatedNumber}
                    onChange={(e) => setVerificationAllocatedNumber(e.target.value)}
                    placeholder="Allocated number"
                    className="rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleClaimExisting()}
                  disabled={claiming}
                  className="mt-4 w-full rounded-xl bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {claiming ? "Locking..." : "Lock this student on this device"}
                </button>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Select a student from the list first.
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Register manually
            </h2>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
              Use this only when the student is not yet in the list. Name, surname, and allocated number are saved and used for future device verification.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Name"
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Surname"
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                value={allocatedNumber}
                onChange={(e) => setAllocatedNumber(e.target.value)}
                placeholder="Allocated number"
                className="rounded-xl border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900 sm:col-span-2"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleRegister()}
              disabled={claiming}
              className="mt-4 w-full rounded-xl border border-slate-300 px-5 py-3 font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-800"
            >
              {claiming ? "Saving..." : "Save and continue"}
            </button>
          </div>

          <Link
            href={{ pathname: "/dashboard", query: { subject: subjectCode } }}
            className="block rounded-xl border border-slate-300 bg-white px-5 py-3 text-center font-semibold text-slate-900 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
          >
            Open dashboard with current lock
          </Link>
        </section>
      </div>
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
