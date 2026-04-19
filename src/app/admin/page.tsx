"use client";

import { useEffect, useMemo, useState } from "react";
import { getSubjectAssets } from "@/lib/contentRegistry";
import type { InterventionAssessment } from "@/lib/n5Intervention";
import type { AttemptState, SubjectCode } from "@/lib/interventionAttempt";
import type { ReleaseState } from "@/lib/interventionStore";
import type { InterventionSubjectDefinition } from "@/lib/interventionCatalog";
import type { StudentIdentity } from "@/lib/studentIdentity";

type AdminPayload = {
  attempts: AttemptState[];
  releases: ReleaseState[];
  identities: StudentIdentity[];
  subjects: InterventionSubjectDefinition[];
  storageMode?: "file" | "memory";
};

type StudentSummary = {
  subjectCode: SubjectCode;
  studentCode: string;
  identity: StudentIdentity | null;
  latestAttempt: AttemptState | null;
  release: ReleaseState | null;
};

async function fetchAdminData() {
  const response = await fetch("/api/intervention/admin", { cache: "no-store" });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? "Failed to load admin data");
  }
  return (await response.json()) as AdminPayload;
}

async function updateRelease(
  studentCode: string,
  subjectCode: SubjectCode,
  releasedAssessmentId: string
) {
  const response = await fetch("/api/intervention/release", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ studentCode, subjectCode, releasedAssessmentId }),
  });

  if (!response.ok) {
    throw new Error("Failed to update release");
  }
}

async function saveRosterStudent(payload: {
  subjectCode: SubjectCode;
  allocatedNumber: string;
  firstName: string;
  lastName?: string;
}) {
  const response = await fetch("/api/intervention/students", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Failed to save roster student");
  }
}

async function saveRosterBatch(payload: {
    students: Array<{
      subjectCode: SubjectCode;
      allocatedNumber: string;
      firstName: string;
      lastName?: string;
    }>;
  }) {
  const response = await fetch("/api/intervention/students", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Failed to save roster batch");
  }
}

function parseRosterRows(input: string) {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(",").map((part) => part.trim()))
    .filter((parts) => parts.length >= 3)
    .map(([subjectCode, allocatedNumber, firstName, lastName = ""]) => ({
      subjectCode: subjectCode.toLowerCase() as SubjectCode,
      allocatedNumber,
      firstName,
      lastName,
    }))
    .filter(
      (student) =>
        ["cat", "n5", "n6"].includes(student.subjectCode) &&
        student.allocatedNumber &&
        student.firstName
    );
}

export default function AdminPage() {
  const [data, setData] = useState<AdminPayload>({
    attempts: [],
    releases: [],
    identities: [],
    subjects: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rosterSubject, setRosterSubject] = useState<SubjectCode>("cat");
  const [rosterFirstName, setRosterFirstName] = useState("");
  const [rosterLastName, setRosterLastName] = useState("");
  const [rosterAllocatedNumber, setRosterAllocatedNumber] = useState("");
  const [rosterBulkInput, setRosterBulkInput] = useState("");
  const [rosterMessage, setRosterMessage] = useState("");
  const [rosterSaving, setRosterSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetchAdminData()
      .then((payload) => {
        if (!cancelled) {
          setData(payload);
          setError("");
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          const message =
            loadError instanceof Error ? loadError.message : "Could not load teacher control data.";
          setError(
            message === "teacher_access_required"
              ? "Teacher PIN is required before the control panel can load."
              : message === "Failed to load admin data"
                ? "Could not load teacher control data."
              : message
          );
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
  }, []);

  const students = useMemo<StudentSummary[]>(() => {
    const studentMap = new Map<string, StudentSummary>();

    data.identities.forEach((identity) => {
      studentMap.set(`${identity.studentCode}::${identity.subjectCode}`, {
        subjectCode: identity.subjectCode,
        studentCode: identity.studentCode,
        identity,
        latestAttempt: null,
        release: null,
      });
    });

    data.releases.forEach((release) => {
      const existing = studentMap.get(`${release.studentCode}::${release.subjectCode}`);
      studentMap.set(`${release.studentCode}::${release.subjectCode}`, {
        subjectCode: release.subjectCode,
        studentCode: release.studentCode,
        identity: existing?.identity ?? null,
        latestAttempt: existing?.latestAttempt ?? null,
        release,
      });
    });

    data.attempts.forEach((attempt) => {
      const subjectCode = attempt.subjectCode ?? "n5";
      const key = `${attempt.studentCode}::${subjectCode}`;
      const existing = studentMap.get(key);
      if (!existing) {
        studentMap.set(key, {
          subjectCode,
          studentCode: attempt.studentCode,
          identity: null,
          latestAttempt: attempt,
          release: null,
        });
        return;
      }

      if (
        !existing.latestAttempt ||
        attempt.updatedAt > existing.latestAttempt.updatedAt
      ) {
        existing.latestAttempt = attempt;
      }
    });

    return Array.from(studentMap.values()).sort((a, b) =>
      `${a.studentCode}-${a.subjectCode}`.localeCompare(`${b.studentCode}-${b.subjectCode}`)
    );
  }, [data]);

  const handleReleaseChange = async (
    studentCode: string,
    subjectCode: SubjectCode,
    releasedAssessmentId: string
  ) => {
    await updateRelease(studentCode, subjectCode, releasedAssessmentId);
    const refreshed = await fetchAdminData();
    setData(refreshed);
  };

  const handleRosterSave = async () => {
    setRosterSaving(true);
    setRosterMessage("");

    try {
      await saveRosterStudent({
        subjectCode: rosterSubject,
        allocatedNumber: rosterAllocatedNumber,
        firstName: rosterFirstName,
        lastName: rosterLastName,
      });
      setRosterFirstName("");
      setRosterLastName("");
      setRosterAllocatedNumber("");
      setRosterMessage("Student saved to roster.");
      const refreshed = await fetchAdminData();
      setData(refreshed);
    } catch {
      setRosterMessage("Could not save roster student. Teacher access may have expired.");
    } finally {
      setRosterSaving(false);
    }
  };

  const handleRosterBatchSave = async () => {
    setRosterSaving(true);
    setRosterMessage("");

    try {
      const students = parseRosterRows(rosterBulkInput);
      if (!students.length) {
        setRosterMessage("No valid roster rows found.");
        return;
      }

      await saveRosterBatch({ students });
      setRosterBulkInput("");
      setRosterMessage(`${students.length} students imported into the roster.`);
      const refreshed = await fetchAdminData();
      setData(refreshed);
    } catch {
      setRosterMessage("Could not import roster batch. Teacher access may have expired.");
    } finally {
      setRosterSaving(false);
    }
  };

  const assessmentsBySubject = useMemo(
    () =>
      Object.fromEntries(
        data.subjects.map((subject) => [subject.code, subject.assessments])
      ) as Record<SubjectCode, InterventionAssessment[]>,
    [data.subjects]
  );

  const rosterBySubject = useMemo(
    () =>
      (["cat", "n5", "n6"] as SubjectCode[]).map((subjectCode) => ({
        subjectCode,
        students: data.identities.filter((identity) => identity.subjectCode === subjectCode),
      })),
    [data.identities]
  );
  const assetLibrarySummary = useMemo(
    () =>
      (["cat", "n5", "n6"] as SubjectCode[]).map((subjectCode) => {
        const assets = getSubjectAssets(subjectCode);
        return {
          subjectCode,
          total: assets.length,
          labs: assets.filter((asset) => asset.kind === "lab").length,
          papers: assets.filter((asset) => asset.kind === "past_paper").length,
          guides: assets.filter((asset) => ["guide", "syllabus", "framework"].includes(asset.kind))
            .length,
        };
      }),
    []
  );

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8 mt-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          Sankofa Digital Edu_Labs Teacher Control Panel
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-2">
          Inspect CAT, N5, and N6 student progress, leak patterns, and change
          which gate is released per student.
        </p>
      </div>

      {error ? (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          <div>{error}</div>
          {error.includes("Teacher PIN") ? (
            <a
              href="/teacher-access?next=/admin"
              className="mt-3 inline-flex rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/30"
            >
              Open Teacher Access
            </a>
          ) : null}
        </div>
      ) : null}
      {loading ? <div className="mb-6 text-slate-500">Loading admin data...</div> : null}
      {data.storageMode === "memory" ? (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
          Production fallback mode is active. Data is not yet on a durable managed backend.
        </div>
      ) : null}

      <div className="mb-8 grid gap-4 md:grid-cols-3">
        {assetLibrarySummary.map((item) => (
          <div
            key={item.subjectCode}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-amber-600">
              {item.subjectCode}
            </div>
            <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
              {item.total}
            </div>
            <div className="mt-1 text-sm text-slate-500">Mapped app resources</div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-slate-50 px-2 py-2 dark:bg-zinc-950">
                <div className="font-bold text-slate-900 dark:text-white">{item.labs}</div>
                <div className="text-slate-500">Labs</div>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-2 dark:bg-zinc-950">
                <div className="font-bold text-slate-900 dark:text-white">{item.papers}</div>
                <div className="text-slate-500">Papers</div>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-2 dark:bg-zinc-950">
                <div className="font-bold text-slate-900 dark:text-white">{item.guides}</div>
                <div className="text-slate-500">Guides</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-8 grid gap-8 lg:grid-cols-[0.9fr,1.1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
            Student Roster Manager
          </h2>
          <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
            Preload CAT, N5, and N6 students here so they select from a teacher-controlled list instead of self-registering. One reliable name plus an access number is enough; surname is optional.
          </p>
          <div className="space-y-4">
            <select
              value={rosterSubject}
              onChange={(e) => setRosterSubject(e.target.value as SubjectCode)}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
            >
              <option value="cat">CAT</option>
              <option value="n5">N5</option>
              <option value="n6">N6</option>
            </select>
            <input
              value={rosterFirstName}
              onChange={(e) => setRosterFirstName(e.target.value)}
              placeholder="Name or surname"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <input
              value={rosterLastName}
              onChange={(e) => setRosterLastName(e.target.value)}
              placeholder="Surname (optional)"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <input
              value={rosterAllocatedNumber}
              onChange={(e) => setRosterAllocatedNumber(e.target.value)}
              placeholder="Allocated number"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              type="button"
              onClick={() => void handleRosterSave()}
              disabled={rosterSaving}
              className="w-full rounded-lg bg-amber-600 px-5 py-3 font-bold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {rosterSaving ? "Saving..." : "Add To Roster"}
            </button>
            <div className="rounded-xl border border-dashed border-slate-300 p-4 dark:border-zinc-700">
              <div className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">
                Bulk import
              </div>
              <p className="mb-3 text-xs text-slate-500">
                Paste one student per line in this format:
                <br />
                <span className="font-mono">subjectCode,allocatedNumber,name[,surname]</span>
              </p>
              <textarea
                value={rosterBulkInput}
                onChange={(e) => setRosterBulkInput(e.target.value)}
                placeholder={"cat,CAT001,Ayanda,Mokoena\nn5,N5001,Lebo\nn6,N6001,Thato,Khumalo"}
                className="min-h-40 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <a
                  href="/templates/student-roster-template.csv"
                  className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700 hover:text-amber-800"
                >
                  Download CSV template
                </a>
                <button
                  type="button"
                  onClick={() => void handleRosterBatchSave()}
                  disabled={rosterSaving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {rosterSaving ? "Importing..." : "Import Batch"}
                </button>
              </div>
            </div>
            {rosterMessage ? (
              <div className="text-sm text-slate-500">{rosterMessage}</div>
            ) : null}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
            Preloaded Students
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {rosterBySubject.map((group) => (
              <div key={group.subjectCode}>
                <div className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-600">
                  {group.subjectCode}
                </div>
                <div className="space-y-2">
                  {group.students.length > 0 ? (
                    group.students.map((student) => (
                      <div
                        key={`${student.subjectCode}-${student.studentCode}`}
                        className="rounded-xl border border-slate-200 px-3 py-3 text-sm dark:border-zinc-800"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {student.firstName} {student.lastName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {student.allocatedNumber} / {student.studentCode}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-500 dark:border-zinc-700">
                      No roster entries yet.
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 dark:bg-zinc-950">
            <tr>
              <th className="px-4 py-3 text-left">Student</th>
              <th className="px-4 py-3 text-left">Allocated No.</th>
              <th className="px-4 py-3 text-left">Subject</th>
              <th className="px-4 py-3 text-left">Released Gate</th>
              <th className="px-4 py-3 text-left">Latest Score</th>
              <th className="px-4 py-3 text-left">Latest Leaks</th>
              <th className="px-4 py-3 text-left">Change Release</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const score =
                student.latestAttempt?.score !== undefined &&
                student.latestAttempt?.total
                  ? `${Math.round(
                      (student.latestAttempt.score / student.latestAttempt.total) * 100
                    )}%`
                  : "No submission";

              const topLeak = Object.entries(
                student.latestAttempt?.leakCounts ?? {}
              )
                .sort((a, b) => b[1] - a[1])
                .slice(0, 2)
                .map(([leak, count]) => `${leak.replaceAll("_", " ")} (${count})`)
                .join(", ");

              const availableAssessments =
                assessmentsBySubject[student.subjectCode] ?? [];
              const fallbackAssessmentId = availableAssessments[0]?.id ?? "";

              return (
                <tr
                  key={`${student.studentCode}-${student.subjectCode}`}
                  className="border-t border-slate-200 dark:border-zinc-800"
                >
                  <td className="px-4 py-4 font-semibold">
                    {student.identity
                      ? `${student.identity.firstName} ${student.identity.lastName}`
                      : student.studentCode}
                  </td>
                  <td className="px-4 py-4">
                    {student.identity?.allocatedNumber ?? "Not set"}
                  </td>
                  <td className="px-4 py-4 uppercase">{student.subjectCode}</td>
                  <td className="px-4 py-4">
                    {student.release?.releasedAssessmentId ?? fallbackAssessmentId}
                  </td>
                  <td className="px-4 py-4">{score}</td>
                  <td className="px-4 py-4">{topLeak || "No leak data yet"}</td>
                  <td className="px-4 py-4">
                    <select
                      className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2"
                      value={student.release?.releasedAssessmentId ?? fallbackAssessmentId}
                      onChange={(e) =>
                        void handleReleaseChange(
                          student.studentCode,
                          student.subjectCode,
                          e.target.value
                        )
                      }
                    >
                      {availableAssessments.map((assessment) => (
                        <option key={assessment.id} value={assessment.id}>
                          {assessment.code}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
