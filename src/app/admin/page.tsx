"use client";

import { useEffect, useMemo, useState } from "react";
import { getSubjectAssets } from "@/lib/contentRegistry";
import type { InterventionAssessment } from "@/lib/n5Intervention";
import type { AttemptState, SubjectCode } from "@/lib/interventionAttempt";
import { getAssessmentCodePresets } from "@/lib/assessmentCodePresets";
import { getTopic1Modules } from "@/lib/topic1Modules";
import { topicTaskCatalogN5 } from "@/lib/topicTaskCatalog";
import {
  TOPIC4_CODE,
  TOPIC4_REQUIRED_ARTIFACTS,
  buildTopicSectionSnapshot,
  inferTopic1SectionCode,
  inferTopic2SectionCode,
  inferTopic4SectionCode,
  type TopicContentState,
} from "@/lib/topicContentLifecycle";
import { buildLowScoreSupportTemplate as buildAutoTemplate } from "@/lib/supportIntervention";
import {
  buildFocusedLearningPath,
  getRiskTag,
  type StudentAcademicProfile,
} from "@/lib/studentPerformance";
import type {
  InterventionEvent,
  ReleaseState,
  ScriptUploadState,
  SupportAssignmentState,
} from "@/lib/interventionStore";
import type { InterventionSubjectDefinition } from "@/lib/interventionCatalog";
import type { StudentIdentity } from "@/lib/studentIdentity";

type AdminPayload = {
  attempts: AttemptState[];
  releases: ReleaseState[];
  profiles: StudentAcademicProfile[];
  identities: StudentIdentity[];
  subjects: InterventionSubjectDefinition[];
  supportAssignments: SupportAssignmentState[];
  events: InterventionEvent[];
  uploads: ScriptUploadState[];
  duplicateAudit?: Array<{
    subjectCode: SubjectCode;
    canonical: StudentIdentity;
    legacy: StudentIdentity[];
  }>;
  contentAudit?: {
    generatedAt: number;
    totals: {
      assessments: number;
      assets: number;
      evidenceItems: number;
      mappedAssessments: number;
      explicitPlans: number;
      autoPlans: number;
      missingMappingAssessments: number;
      missingFileAssessments: number;
      orphanAssets: number;
      orphanEvidence: number;
    };
    missingAssetFiles: Array<{
      assetId: string;
      path: string;
    }>;
    orphanAssetIds: string[];
    orphanEvidenceIds: string[];
    assessmentAudits: Array<{
      subjectCode: SubjectCode;
      assessmentId: string;
      assessmentCode: string;
      assessmentTitle: string;
      explicitResourcePlan: boolean;
      explicitEvidencePlan: boolean;
      sourceAssetIds: string[];
      remediationAssetIds: string[];
      evidenceIds: string[];
      missingSourceAssetIds: string[];
      missingRemediationAssetIds: string[];
      missingEvidenceIds: string[];
      missingAssetFiles: string[];
      status: "ok" | "missing_mapping" | "missing_file";
    }>;
    sourceLedGateReadiness: Array<{
      subjectCode: SubjectCode;
      gateId: string;
      gateTitle: string;
      sourceClassified: boolean;
      sourceReproducible: boolean;
      artifactGenerated: boolean;
      docxContractReady: boolean;
      markingContractReady: boolean;
      cypressCovered: boolean;
      mobileA11yCovered: boolean;
      releaseState: "ready" | "blocked";
      blockers: string[];
    }>;
  };
  storageMode?: "file" | "memory";
  topicSectionStates?: Array<{
    subjectCode: SubjectCode;
    topicCode: string;
    sectionCode: string;
    contentState: TopicContentState;
    updatedAt: number;
    updatedBy: string;
  }>;
};

type StudentSummary = {
  subjectCode: SubjectCode;
  studentCode: string;
  identity: StudentIdentity | null;
  latestAttempt: AttemptState | null;
  release: ReleaseState | null;
  supportCount: number;
};

type ConsolePanel =
  | "overview"
  | "release"
  | "roster"
  | "attempts"
  | "leaks"
  | "support"
  | "uploads"
  | "content";

const consolePanelHashes: Record<string, ConsolePanel> = {
  "#overview": "overview",
  "#release": "release",
  "#roster": "roster",
  "#attempts": "attempts",
  "#leaks": "leaks",
  "#support": "support",
  "#uploads": "uploads",
  "#content": "content",
};

const consolePanelAnchorByPanel: Record<ConsolePanel, string> = {
  overview: "overview",
  release: "release",
  roster: "roster",
  attempts: "attempts",
  leaks: "leaks",
  support: "support",
  uploads: "uploads",
  content: "content",
};

type RosterProfileCodeGroup = {
  subjectCode: SubjectCode;
  students: StudentIdentity[];
};

const semesterAssessmentOptionsBySubject: Record<
  SubjectCode,
  Array<{ value: string; label: string }>
> = {
  cat: getAssessmentCodePresets("cat"),
  n5: getAssessmentCodePresets("n5"),
  n6: getAssessmentCodePresets("n6"),
};
const topic1Wave1Modules = getTopic1Modules("wave1");

async function fetchAdminData() {
  const response = await fetch("/api/intervention/admin", { cache: "no-store" });
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? "Failed to load admin data");
  }
  return (await response.json()) as AdminPayload;
}

async function cleanupLegacyDuplicates() {
  const response = await fetch("/api/intervention/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "cleanup_legacy_duplicates" }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    result?: { deactivatedCount?: number };
  };

  if (!response.ok) {
    throw new Error(payload.error ?? "Failed to cleanup legacy duplicates");
  }

  return payload.result ?? { deactivatedCount: 0 };
}

async function setIdentityActiveState(
  entries: Array<{ subjectCode: SubjectCode; studentCode: string }>,
  isActive: boolean
) {
  const response = await fetch("/api/intervention/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "set_identity_active_state", entries, isActive }),
  });

  if (!response.ok) {
    throw new Error("Failed to update identity active state");
  }
}

async function reactivateAllIdentities() {
  const response = await fetch("/api/intervention/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "reactivate_all_identities" }),
  });
  if (!response.ok) {
    throw new Error("Failed to reactivate identities");
  }
}

async function rotateIdentityAccessCode(payload: {
  subjectCode: SubjectCode;
  studentCode: string;
  nextAllocatedNumber: string;
}) {
  const response = await fetch("/api/intervention/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "rotate_identity_access_code", ...payload }),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to rotate identity access code");
  }

  const data = (await response.json()) as { identity: StudentIdentity };
  return data.identity;
}

async function exportIdentityAudit(subjectCode: SubjectCode | "all") {
  const response = await fetch("/api/intervention/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "export_identity_audit",
      subjectCode: subjectCode === "all" ? undefined : subjectCode,
    }),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Failed to export identity audit");
  }

  return (await response.json()) as {
    identities: StudentIdentity[];
    events: InterventionEvent[];
  };
}

async function fetchOperationalReport() {
  const response = await fetch("/api/intervention/report", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not generate weekly report");
  }
  return (await response.json()) as {
    generatedAt: number;
    markdown: string;
  };
}

async function clearIntegrityHold(payload: {
  studentCode: string;
  subjectCode: SubjectCode;
  assessmentId: string;
}) {
  const response = await fetch("/api/intervention/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventName: "integrity_review_cleared",
      studentCode: payload.studentCode,
      subjectCode: payload.subjectCode,
      assessmentId: payload.assessmentId,
      metadata: {
        clearedBy: "lecturer",
        note: "Integrity hold reviewed and cleared in admin queue.",
      },
    }),
  });

  if (!response.ok) {
    throw new Error("Could not clear integrity hold.");
  }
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

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    missingPrerequisites?: string[];
  };

  if (!response.ok) {
    if (data.error === "prerequisite_gates_incomplete") {
      throw new Error(
        `Prerequisites not completed: ${(data.missingPrerequisites ?? []).join(", ")}`
      );
    }
    if (data.error === "attempt_integrity_review_required") {
      throw new Error(
        "Release blocked: latest attempt is under integrity review. Lecturer clearance is required first."
      );
    }
    if (data.error === "critical_recovery_incomplete") {
      throw new Error(
        "Release blocked: critical recovery is incomplete for the latest low-score gate."
      );
    }

    throw new Error(data.error ?? "Failed to update release");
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

async function saveSupportAssignment(payload: {
  studentCode: string;
  subjectCode: SubjectCode;
  assessmentId: string;
  assetIds: string[];
  note: string;
}) {
  const response = await fetch("/api/intervention/support", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Failed to save support assignment");
  }
}

async function setTopicSectionState(payload: {
  subjectCode: SubjectCode;
  topicCode: string;
  sectionCode: string;
  contentState: TopicContentState;
}) {
  const response = await fetch("/api/intervention/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "set_topic_section_state", ...payload }),
  });
  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
    missingArtifacts?: string[];
  };
  if (!response.ok) {
    if (
      body.error === "topic_section_release_blocked_missing_artifacts" &&
      body.missingArtifacts?.length
    ) {
      throw new Error(`Missing artifacts: ${body.missingArtifacts.join(", ")}`);
    }
    throw new Error("Failed to update topic section state");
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

function preflightRosterRows(
  rows: ReturnType<typeof parseRosterRows>,
  existing: StudentIdentity[]
) {
  const problems: string[] = [];
  const existingKeys = new Set(
    existing.map((identity) => `${identity.subjectCode}::${identity.allocatedNumber}`)
  );
  const batchKeys = new Set<string>();

  for (const row of rows) {
    const key = `${row.subjectCode}::${row.allocatedNumber.toUpperCase()}`;
    if (batchKeys.has(key)) {
      problems.push(`Duplicate row in batch: ${key}`);
    }
    batchKeys.add(key);
    if (existingKeys.has(key)) {
      problems.push(`Already exists in roster: ${key}`);
    }
  }

  return {
    ok: problems.length === 0,
    problems,
  };
}

function getSubjectProfileCodePrefix(subjectCode: SubjectCode) {
  if (subjectCode === "cat") return "CAT";
  return subjectCode.toUpperCase();
}

function isMrOttoProfile(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim().toLowerCase().replace(/\s+/g, " ") === "mr otto";
}

function buildRosterProfileCode(input: {
  subjectCode: SubjectCode;
  firstName: string;
  lastName: string;
  existing: StudentIdentity[];
}) {
  const prefix = getSubjectProfileCodePrefix(input.subjectCode);
  const existingCodes = new Set(
    input.existing
      .filter((identity) => identity.subjectCode === input.subjectCode)
      .map((identity) => identity.allocatedNumber.toUpperCase())
  );

  if (isMrOttoProfile(input.firstName, input.lastName)) {
    const ottoCode = `${prefix}OTTO1`;
    if (!existingCodes.has(ottoCode)) {
      return ottoCode;
    }
  }

  const numericSuffixes = input.existing
    .filter((identity) => identity.subjectCode === input.subjectCode)
    .map((identity) => identity.allocatedNumber.toUpperCase())
    .map((code) => code.match(new RegExp(`^${prefix}(\\d+)$`))?.[1])
    .filter((value): value is string => Boolean(value))
    .map((value) => Number.parseInt(value, 10))
    .filter(Number.isFinite);
  const nextNumber = Math.max(0, ...numericSuffixes) + 1;
  const width = input.subjectCode === "cat" ? 3 : 4;
  return `${prefix}${String(nextNumber).padStart(width, "0")}`;
}

function sortProfileCodesWithMrOttoFirst(left: StudentIdentity, right: StudentIdentity) {
  const leftIsOtto = isMrOttoProfile(left.firstName, left.lastName);
  const rightIsOtto = isMrOttoProfile(right.firstName, right.lastName);
  if (leftIsOtto !== rightIsOtto) {
    return leftIsOtto ? -1 : 1;
  }
  return `${left.lastName} ${left.firstName} ${left.allocatedNumber}`.localeCompare(
    `${right.lastName} ${right.firstName} ${right.allocatedNumber}`
  );
}

function buildRosterProfileCodeGroups(identities: StudentIdentity[]): RosterProfileCodeGroup[] {
  return (["cat", "n5", "n6"] as SubjectCode[]).map((subjectCode) => ({
    subjectCode,
    students: identities
      .filter((identity) => identity.subjectCode === subjectCode)
      .sort(sortProfileCodesWithMrOttoFirst),
  }));
}

function escapeHtml(value: string | number | boolean | null | undefined) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeCsvValue(value: string | number | boolean | null | undefined) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function buildRosterProfileCodeCsv(groups: RosterProfileCodeGroup[]) {
  const rows = [["Subject", "Learner", "Profile code", "Student code", "Status"]];
  for (const group of groups) {
    for (const student of group.students) {
      rows.push([
        group.subjectCode.toUpperCase(),
        getStudentDisplayName(student, student.studentCode),
        student.allocatedNumber,
        student.studentCode,
        student.isActive === false ? "Inactive" : "Active",
      ]);
    }
  }
  return rows.map((row) => row.map(escapeCsvValue).join(",")).join("\r\n");
}

function buildIdentityAuditCsv(input: {
  identities: StudentIdentity[];
  events: InterventionEvent[];
  generatedAt: number;
}) {
  const identityRows = [
    ["section", "subject", "learner", "profileCode", "studentCode", "status", "updatedAt"],
    ...input.identities.map((identity) => [
      "identity",
      identity.subjectCode.toUpperCase(),
      `${identity.firstName} ${identity.lastName}`.trim() || identity.studentCode,
      identity.allocatedNumber,
      identity.studentCode,
      identity.isActive === false ? "inactive" : "active",
      new Date(identity.updatedAt).toISOString(),
    ]),
  ];
  const eventRows = [
    ["section", "subject", "event", "studentCode", "assessmentId", "metadata", "createdAt"],
    ...input.events.map((event) => [
      "event",
      event.subjectCode?.toUpperCase() ?? "SYSTEM",
      event.eventName,
      event.studentCode,
      event.assessmentId ?? "",
      JSON.stringify(event.metadata),
      new Date(event.createdAt).toISOString(),
    ]),
  ];

  return [
    ["generatedAt", new Date(input.generatedAt).toISOString()].map(escapeCsvValue).join(","),
    "",
    ...identityRows.map((row) => row.map(escapeCsvValue).join(",")),
    "",
    ...eventRows.map((row) => row.map(escapeCsvValue).join(",")),
  ].join("\r\n");
}

function buildIdentityAuditMarkdown(input: {
  identities: StudentIdentity[];
  events: InterventionEvent[];
  generatedAt: number;
}) {
  const identityRows = input.identities
    .map(
      (identity) =>
        `| ${identity.subjectCode.toUpperCase()} | ${getStudentDisplayName(
          identity,
          identity.studentCode
        )} | ${identity.allocatedNumber} | ${identity.studentCode} | ${
          identity.isActive === false ? "inactive" : "active"
        } | ${new Date(identity.updatedAt).toISOString()} |`
    )
    .join("\n");
  const eventRows = input.events
    .map(
      (event) =>
        `| ${event.subjectCode?.toUpperCase() ?? "SYSTEM"} | ${event.eventName} | ${
          event.studentCode
        } | ${event.assessmentId ?? "-"} | ${JSON.stringify(event.metadata)} | ${new Date(
          event.createdAt
        ).toISOString()} |`
    )
    .join("\n");

  return `# Lecturer Identity Audit Export

Generated: ${new Date(input.generatedAt).toISOString()}

This lecturer-only audit proves profile-code rotation, active/inactive state, and override activity without exposing it on student surfaces.

## Identity Register

| Subject | Learner | Profile code | Student code | Status | Updated |
|---|---|---|---|---|---|
${identityRows || "| - | - | - | - | - | - |"}

## Audit Events

| Subject | Event | Student code | Assessment | Metadata | Created |
|---|---|---|---|---|---|
${eventRows || "| - | - | - | - | - | - |"}
`;
}

function buildRosterProfileCodeHandoutHtml(groups: RosterProfileCodeGroup[]) {
  const generatedAt = new Date().toLocaleString();
  const sections = groups
    .map((group) => {
      const rows =
        group.students.length > 0
          ? group.students
              .map(
                (student, index) =>
                  `<tr><td>${index + 1}</td><td>${escapeHtml(
                    getStudentDisplayName(student, student.studentCode)
                  )}</td><td class="code">${escapeHtml(
                    student.allocatedNumber
                  )}</td><td>${escapeHtml(student.studentCode)}</td><td>${escapeHtml(
                    student.isActive === false ? "Inactive" : "Active"
                  )}</td></tr>`
              )
              .join("")
          : `<tr><td colspan="5" class="empty">No roster entries.</td></tr>`;

      return `<section><h2>${escapeHtml(
        group.subjectCode.toUpperCase()
      )} Profile Codes</h2><table><thead><tr><th>#</th><th>Learner</th><th>Profile code</th><th>Student code</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></section>`;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"/><title>Lecturer Profile Code Handout</title><style>@page{margin:14mm}body{font-family:Arial,sans-serif;color:#111827;margin:0;padding:24px}header{border-bottom:3px solid #f59e0b;margin-bottom:20px;padding-bottom:12px}h1{font-size:24px;margin:0 0 6px}h2{font-size:16px;margin:24px 0 8px;text-transform:uppercase;letter-spacing:.08em}p{margin:4px 0;color:#4b5563}.warning{font-weight:700;color:#92400e}.meta{font-size:12px;color:#6b7280}table{border-collapse:collapse;width:100%;page-break-inside:auto}tr{page-break-inside:avoid;page-break-after:auto}th,td{border:1px solid #d1d5db;padding:8px;text-align:left;font-size:12px}th{background:#f3f4f6}.code{font-family:Consolas,monospace;font-size:14px;font-weight:700;letter-spacing:.08em}.empty{color:#6b7280;text-align:center}section{break-inside:avoid}@media print{body{padding:0}.no-print{display:none}}</style></head><body><header><h1>Lecturer Profile Code Handout</h1><p class="warning">Lecturer-only. Give each learner only their own profile code.</p><p class="meta">Generated ${escapeHtml(
    generatedAt
  )}. Mr Otto is listed first where present.</p></header>${sections}<button class="no-print" onclick="window.print()" style="margin-top:24px;padding:10px 14px;font-weight:700">Print</button></body></html>`;
}

function getStudentDisplayName(identity: StudentIdentity | null, studentCode: string) {
  if (!identity) {
    return studentCode;
  }

  const name = [identity.firstName, identity.lastName].filter(Boolean).join(" ").trim();
  return name || studentCode;
}

function getAttemptPercent(attempt: AttemptState | null) {
  if (!attempt?.total || typeof attempt.score !== "number") {
    return null;
  }

  return Math.round((attempt.score / attempt.total) * 100);
}

function buildLowScoreSupportTemplate(
  subjectCode: SubjectCode,
  leakCounts: Record<string, number> | undefined
) {
  return buildAutoTemplate(subjectCode, leakCounts);
}

function getUploadKindLabel(kind: ScriptUploadState["uploadKind"]) {
  switch (kind) {
    case "script_photo":
      return "Script Photo";
    case "memo_rubric":
      return "Memo / Rubric";
    case "lecturer_comment":
      return "Lecturer Comment";
    case "leak_tags":
      return "Leak Tags";
    case "semester_review":
      return "Semester Review";
    case "semester_marks":
      return "Semester Marks";
    case "question_bank_archive":
      return "Question Bank";
    default:
      return "Other";
  }
}

function getTopicSectionSupportAssessmentId(topicCode: string, sectionCode: string) {
  const key = `${topicCode.toLowerCase()}::${sectionCode.toUpperCase()}`;
  if (key === "topic2::1A") return "gate-01b";
  if (key === "topic2::1B") return "gate-01b2";
  if (key === "topic2::2A") return "gate-01c";
  if (key === "topic2::2B") return "gate-01d";
  if (key === "topic2::3") return "gate-01e";
  if (key === "topic2::MASTERY") return "gate-01f";
  if (key === "topic1::1") return "topic1-section1";
  if (key === "topic1::2") return "topic1-section2";
  if (key === "topic1::3") return "topic1-section3";
  if (key === "topic1::4") return "topic1-section4";
  if (key === "topic1::5") return "topic1-section5";
  if (key === "topic1::6") return "topic1-section6";
  if (key === "topic1::7") return "topic1-section7";
  if (key === "topic1::8") return "topic1-section8";
  if (key === "topic1::MASTERY") return "topic1-mastery";
  if (key === "topic4::1A") return "topic4-section1a";
  if (key === "topic4::1B") return "topic4-section1b";
  if (key === "topic4::1C") return "topic4-section1c";
  if (key === "topic4::2A") return "topic4-section2a";
  if (key === "topic4::2B") return "topic4-section2b";
  if (key === "topic4::2C") return "topic4-section2c";
  if (key === "topic4::3A") return "topic4-section3a";
  if (key === "topic4::3B") return "topic4-section3b";
  if (key === "topic4::4") return "topic4-section4";
  if (key === "topic4::MASTERY") return "topic4-mastery";
  return "";
}

function buildTopicLifecycleAuditMarkdown(input: {
  snapshots: Array<{
    topicCode: string;
    sectionCode: string;
    contentState: string;
    requiredArtifacts: string[];
    presentArtifacts: string[];
    missingArtifacts: string[];
  }>;
  generatedAt: number;
}) {
  const header = `# Topic Lifecycle Audit\n\nGenerated: ${new Date(input.generatedAt).toISOString()}\n\n`;
  const tableHead =
    "| Topic | Section | State | Required | Present | Missing |\n|---|---|---|---|---|---|\n";
  const rows = input.snapshots
    .map(
      (row) =>
        `| ${row.topicCode.toUpperCase()} | ${row.sectionCode} | ${row.contentState} | ${row.requiredArtifacts.join(", ")} | ${row.presentArtifacts.join(", ") || "-"} | ${row.missingArtifacts.join(", ") || "-"} |`
    )
    .join("\n");
  return `${header}${tableHead}${rows}\n`;
}

function buildTopicLifecycleAuditCsv(input: {
  snapshots: Array<{
    topicCode: string;
    sectionCode: string;
    contentState: string;
    requiredArtifacts: string[];
    presentArtifacts: string[];
    missingArtifacts: string[];
  }>;
}) {
  const head = "topicCode,sectionCode,contentState,requiredArtifacts,presentArtifacts,missingArtifacts";
  const lines = input.snapshots.map((row) =>
    [
      row.topicCode,
      row.sectionCode,
      row.contentState,
      row.requiredArtifacts.join("|"),
      row.presentArtifacts.join("|"),
      row.missingArtifacts.join("|"),
    ]
      .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
      .join(",")
  );
  return [head, ...lines].join("\n");
}

const strictTopicAssetKeywordMap: Record<string, string[]> = {
  "topic2::1A": ["topic 2", "section 1a", "worked"],
  "topic2::2A": ["topic 2", "section 2a", "worked"],
  "topic2::2B": ["topic 2", "section 2b", "worked"],
  "topic2::3": ["topic 2", "section 3"],
  "topic2::MASTERY": ["topic 2", "mastery"],
  "topic4::1A": ["topic 4", "section 1a", "worked"],
  "topic4::1B": ["topic 4", "section 1b", "worked"],
  "topic4::1C": ["topic 4", "section 1c", "worked"],
};

function getRiskTrendLabel(percent: number | null) {
  if (percent === null) {
    return "no_data";
  }
  if (percent >= 65) {
    return "improving";
  }
  if (percent >= 45) {
    return "stagnant";
  }
  return "declining";
}

function getCompletedAssessmentsByStudent(attempts: AttemptState[]) {
  return attempts.reduce<Record<string, Set<string>>>((accumulator, attempt) => {
    if (!attempt.submittedAt) {
      return accumulator;
    }

    const subjectCode = attempt.subjectCode ?? "n5";
    const key = `${attempt.studentCode}::${subjectCode}`;
    if (!accumulator[key]) {
      accumulator[key] = new Set<string>();
    }

    accumulator[key].add(attempt.assessmentId);
    return accumulator;
  }, {});
}

export default function AdminPage() {
  const [data, setData] = useState<AdminPayload>({
    attempts: [],
    releases: [],
    profiles: [],
    identities: [],
    subjects: [],
    supportAssignments: [],
    events: [],
    uploads: [],
    topicSectionStates: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [lastLoadedAt, setLastLoadedAt] = useState<number | null>(null);
  const [activePanel, setActivePanel] = useState<ConsolePanel>("overview");
  const [compactMode, setCompactMode] = useState(false);
  const [releaseSortBy, setReleaseSortBy] = useState<"student" | "readiness" | "risk">("student");
  const [releaseSearch, setReleaseSearch] = useState("");

  const [rosterSubject, setRosterSubject] = useState<SubjectCode>("cat");
  const [rosterFirstName, setRosterFirstName] = useState("");
  const [rosterLastName, setRosterLastName] = useState("");
  const [rosterAllocatedNumber, setRosterAllocatedNumber] = useState("");
  const [rosterBulkInput, setRosterBulkInput] = useState("");
  const [rosterMessage, setRosterMessage] = useState("");
  const [rosterSaving, setRosterSaving] = useState(false);
  const [rosterCleanupRunning, setRosterCleanupRunning] = useState(false);
  const [identityUpdating, setIdentityUpdating] = useState(false);
  const [rotationStudentKey, setRotationStudentKey] = useState("");
  const [rotationProfileCode, setRotationProfileCode] = useState("");
  const [identityAuditSubject, setIdentityAuditSubject] = useState<SubjectCode | "all">("all");
  const [identityAuditExporting, setIdentityAuditExporting] = useState(false);

  const [attemptSubjectFilter, setAttemptSubjectFilter] = useState<SubjectCode | "all">("all");
  const [attemptStudentFilter, setAttemptStudentFilter] = useState("");
  const [selectedAttemptKey, setSelectedAttemptKey] = useState("");

  const [leakSubjectFilter, setLeakSubjectFilter] = useState<SubjectCode | "all">("all");

  const [supportSubject, setSupportSubject] = useState<SubjectCode>("n5");
  const [supportStudentSearch, setSupportStudentSearch] = useState("");
  const [supportStudentCode, setSupportStudentCode] = useState("");
  const [supportAssessmentId, setSupportAssessmentId] = useState("");
  const [supportAssetIds, setSupportAssetIds] = useState<string[]>([]);
  const [supportNote, setSupportNote] = useState("");
  const [supportMessage, setSupportMessage] = useState("");
  const [supportSaving, setSupportSaving] = useState(false);
  const [triageRiskFilter, setTriageRiskFilter] = useState<"all" | "critical" | "watch">("all");
  const [triageSubjectFilter, setTriageSubjectFilter] = useState<"all" | SubjectCode>("all");
  const [pinnedTriageLearners, setPinnedTriageLearners] = useState<string[]>([]);
  const [releaseMessage, setReleaseMessage] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportMessage, setReportMessage] = useState("");

  const [uploadSubject, setUploadSubject] = useState<SubjectCode>("n6");
  const [uploadStudentCode, setUploadStudentCode] = useState("");
  const [uploadAssessmentCode, setUploadAssessmentCode] = useState("");
  const [uploadKind, setUploadKind] = useState<ScriptUploadState["uploadKind"]>("script_photo");
  const [uploadNote, setUploadNote] = useState("");
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [autoGenerateCorrections, setAutoGenerateCorrections] = useState(true);
  const [uploadTopicContentState, setUploadTopicContentState] =
    useState<TopicContentState>("draft");
  const [uploading, setUploading] = useState(false);
  const [integrityClearing, setIntegrityClearing] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [topic4StateMessage, setTopic4StateMessage] = useState("");

  useEffect(() => {
    const syncPanelFromHash = () => {
      const panel = consolePanelHashes[window.location.hash];
      if (panel) {
        setActivePanel(panel);
      }
    };

    syncPanelFromHash();
    window.addEventListener("hashchange", syncPanelFromHash);
    return () => window.removeEventListener("hashchange", syncPanelFromHash);
  }, []);

  const loadAdminData = async () => {
    setRefreshing(true);
    try {
      const payload = await fetchAdminData();
      setData(payload);
      setLastLoadedAt(Date.now());
      setError("");
    } catch (loadError) {
      const message =
        loadError instanceof Error ? loadError.message : "Could not load lecturer console data.";
      if (message === "teacher_access_required") {
        window.location.href = "/teacher-access?next=/admin";
        return;
      }
      setError(
        message === "teacher_access_required"
          ? "Lecturer PIN is required before the console can load."
          : message
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadAdminData();
  }, []);

  const subjects = data.subjects;
  const assessmentsBySubject = useMemo(
    () =>
      Object.fromEntries(
        subjects.map((subject) => [subject.code, subject.assessments])
      ) as Record<SubjectCode, InterventionAssessment[]>,
    [subjects]
  );

  const supportCountsByStudent = useMemo(() => {
    return data.supportAssignments.reduce<Record<string, number>>((accumulator, item) => {
      const key = `${item.studentCode}::${item.subjectCode}`;
      accumulator[key] = (accumulator[key] ?? 0) + 1;
      return accumulator;
    }, {});
  }, [data.supportAssignments]);

  const students = useMemo<StudentSummary[]>(() => {
    const studentMap = new Map<string, StudentSummary>();

    data.identities.forEach((identity) => {
      const key = `${identity.studentCode}::${identity.subjectCode}`;
      studentMap.set(key, {
        subjectCode: identity.subjectCode,
        studentCode: identity.studentCode,
        identity,
        latestAttempt: null,
        release: null,
        supportCount: supportCountsByStudent[key] ?? 0,
      });
    });

    data.releases.forEach((release) => {
      const key = `${release.studentCode}::${release.subjectCode}`;
      const existing = studentMap.get(key);
      studentMap.set(key, {
        subjectCode: release.subjectCode,
        studentCode: release.studentCode,
        identity: existing?.identity ?? null,
        latestAttempt: existing?.latestAttempt ?? null,
        release,
        supportCount: supportCountsByStudent[key] ?? 0,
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
          supportCount: supportCountsByStudent[key] ?? 0,
        });
        return;
      }

      if (!existing.latestAttempt || attempt.updatedAt > existing.latestAttempt.updatedAt) {
        existing.latestAttempt = attempt;
      }
    });

    return Array.from(studentMap.values()).sort((left, right) =>
      `${left.subjectCode}-${left.studentCode}`.localeCompare(
        `${right.subjectCode}-${right.studentCode}`
      )
    );
  }, [data.attempts, data.identities, data.releases, supportCountsByStudent]);

  const completedAssessmentsByStudent = useMemo(
    () => getCompletedAssessmentsByStudent(data.attempts),
    [data.attempts]
  );
  const profilesByStudent = useMemo(
    () =>
      new Map<string, StudentAcademicProfile>(
        data.profiles.map((profile) => [
          `${profile.studentCode}::${profile.subjectCode}`,
          profile,
        ])
      ),
    [data.profiles]
  );

  const filteredAttempts = useMemo(() => {
    return data.attempts
      .filter((attempt) => {
        const subjectCode = attempt.subjectCode ?? "n5";
        if (attemptSubjectFilter !== "all" && subjectCode !== attemptSubjectFilter) {
          return false;
        }

        if (!attemptStudentFilter.trim()) {
          return true;
        }

        const identity = data.identities.find(
          (item) => item.studentCode === attempt.studentCode && item.subjectCode === subjectCode
        );
        const studentLabel = `${attempt.studentCode} ${getStudentDisplayName(
          identity ?? null,
          attempt.studentCode
        )}`.toLowerCase();
        return studentLabel.includes(attemptStudentFilter.trim().toLowerCase());
      })
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  }, [attemptStudentFilter, attemptSubjectFilter, data.attempts, data.identities]);

  const selectedAttempt = useMemo(() => {
    if (!selectedAttemptKey) {
      return null;
    }

    return (
      filteredAttempts.find(
        (attempt) =>
          `${attempt.studentCode}::${attempt.subjectCode ?? "n5"}::${attempt.assessmentId}::${attempt.updatedAt}` ===
          selectedAttemptKey
      ) ?? null
    );
  }, [filteredAttempts, selectedAttemptKey]);

  const leakTotals = useMemo(() => {
    const totals = new Map<string, number>();
    const readiness = new Map<string, number>();

    data.attempts.forEach((attempt) => {
      const subjectCode = attempt.subjectCode ?? "n5";
      if (leakSubjectFilter !== "all" && subjectCode !== leakSubjectFilter) {
        return;
      }

      Object.entries(attempt.leakCounts ?? {}).forEach(([leak, count]) => {
        if (!count) {
          return;
        }
        totals.set(leak, (totals.get(leak) ?? 0) + count);
      });

      const band = attempt.result?.readinessBand ?? "unknown";
      readiness.set(band, (readiness.get(band) ?? 0) + 1);
    });

    return {
      leaks: Array.from(totals.entries()).sort((a, b) => b[1] - a[1]),
      readiness: Array.from(readiness.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [data.attempts, leakSubjectFilter]);

  const supportAssets = useMemo(
    () => getSubjectAssets(supportSubject),
    [supportSubject]
  );

  const supportStudents = useMemo(
    () =>
      data.identities
        .filter((identity) => identity.subjectCode === supportSubject)
        .filter((identity) => {
          const query = supportStudentSearch.trim().toLowerCase();
          if (!query) {
            return true;
          }
          const label = `${identity.firstName} ${identity.lastName} ${identity.studentCode} ${identity.allocatedNumber}`.toLowerCase();
          return label.includes(query);
        })
        .sort((a, b) =>
          `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`)
        ),
    [data.identities, supportStudentSearch, supportSubject]
  );
  const uploadStudents = useMemo(
    () =>
      data.identities
        .filter((identity) => identity.subjectCode === uploadSubject)
        .sort((a, b) =>
          `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`)
        ),
    [data.identities, uploadSubject]
  );
  const filteredUploads = useMemo(
    () =>
      data.uploads
        .filter((item) => item.subjectCode === uploadSubject)
        .filter((item) => (uploadStudentCode ? item.studentCode === uploadStudentCode : true))
        .sort((a, b) => b.uploadedAt - a.uploadedAt),
    [data.uploads, uploadStudentCode, uploadSubject]
  );
  const topicSectionStatesMap = useMemo(() => {
    const map = new Map<string, TopicContentState>();
    for (const state of data.topicSectionStates ?? []) {
      map.set(
        `${state.subjectCode}::${state.topicCode.toLowerCase()}::${state.sectionCode.toUpperCase()}`,
        state.contentState
      );
    }
    return map;
  }, [data.topicSectionStates]);
  const topicSectionSnapshots = useMemo(() => {
    const topicUploads = data.uploads.filter(
      (upload) => upload.topicCode === TOPIC4_CODE || upload.topicCode === "topic2"
    );
    const keys = new Set<string>();
    topicUploads.forEach((upload) => {
      if (upload.topicCode && upload.sectionCode) {
        keys.add(
          `${upload.subjectCode}::${upload.topicCode.toLowerCase()}::${upload.sectionCode.toUpperCase()}`
        );
      }
    });
    const snapshots = Array.from(keys).map((key) => {
      const [subjectCode, topicCode, sectionCode] = key.split("::") as [
        SubjectCode,
        string,
        string,
      ];
      return {
        subjectCode,
        ...buildTopicSectionSnapshot({
        topicCode,
        sectionCode,
        contentState: topicSectionStatesMap.get(key) ?? "draft",
        uploads: topicUploads.filter((upload) => upload.subjectCode === subjectCode),
        updatedAt: Date.now(),
        updatedBy: "teacher",
        }),
      };
    });
    return snapshots.sort((a, b) =>
      `${a.topicCode}-${a.sectionCode}`.localeCompare(`${b.topicCode}-${b.sectionCode}`)
    );
  }, [data.uploads, topicSectionStatesMap]);
  const readyTopicPackages = useMemo(
    () =>
      topicSectionSnapshots.filter(
        (section) =>
          section.missingArtifacts.length === 0 &&
          section.contentState !== "released" &&
          (section.topicCode === "topic2" || section.topicCode === TOPIC4_CODE)
      ),
    [topicSectionSnapshots]
  );
  const topicStateEvents = useMemo(
    () =>
      data.events
        .filter((event) => event.eventName === "topic_section_state_changed")
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 12),
    [data.events]
  );

  const supportAssessments = useMemo(
    () => assessmentsBySubject[supportSubject] ?? [],
    [assessmentsBySubject, supportSubject]
  );
  const supportAssignmentsForSubject = useMemo(
    () =>
      data.supportAssignments
        .filter((assignment) => assignment.subjectCode === supportSubject)
        .sort((left, right) => right.updatedAt - left.updatedAt),
    [data.supportAssignments, supportSubject]
  );
  const supportTargetAttempt = useMemo(() => {
    if (!supportStudentCode) {
      return null;
    }

    return (
      data.attempts
        .filter(
          (attempt) =>
            attempt.studentCode === supportStudentCode &&
            (attempt.subjectCode ?? "n5") === supportSubject
        )
        .sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null
    );
  }, [data.attempts, supportStudentCode, supportSubject]);
  const supportTargetPercent = getAttemptPercent(supportTargetAttempt);
  const supportTargetIsLowScore =
    supportTargetPercent !== null && supportTargetPercent <= 40;

  useEffect(() => {
    if (!supportStudents.length) {
      setSupportStudentCode("");
      return;
    }

    setSupportStudentCode((current) =>
      current && supportStudents.some((student) => student.studentCode === current)
        ? current
        : supportStudents[0].studentCode
    );
  }, [supportStudents]);

  useEffect(() => {
    if (!uploadStudents.length) {
      setUploadStudentCode("");
      return;
    }

    setUploadStudentCode((current) =>
      current && uploadStudents.some((student) => student.studentCode === current)
        ? current
        : uploadStudents[0].studentCode
    );
  }, [uploadStudents]);

  useEffect(() => {
    if (!supportAssessments.length) {
      setSupportAssessmentId("");
      return;
    }

    setSupportAssessmentId((current) =>
      current && supportAssessments.some((assessment) => assessment.id === current)
        ? current
        : supportAssessments[0].id
    );
  }, [supportAssessments]);

  useEffect(() => {
    if (!supportStudentCode || !supportAssessmentId) {
      setSupportAssetIds([]);
      setSupportNote("");
      return;
    }

    const existing =
      data.supportAssignments.find(
        (assignment) =>
          assignment.studentCode === supportStudentCode &&
          assignment.subjectCode === supportSubject &&
          assignment.assessmentId === supportAssessmentId
      ) ?? null;

    if (!existing) {
      setSupportAssetIds([]);
      setSupportNote("");
      return;
    }

    setSupportAssetIds(existing.assetIds);
    setSupportNote(existing.note ?? "");
  }, [data.supportAssignments, supportAssessmentId, supportStudentCode, supportSubject]);

  const handleReleaseChange = async (
    studentCode: string,
    subjectCode: SubjectCode,
    releasedAssessmentId: string
  ) => {
    setReleaseMessage("");
    try {
      await updateRelease(studentCode, subjectCode, releasedAssessmentId);
      await loadAdminData();
      setReleaseMessage("Release updated.");
    } catch (releaseError) {
      const message =
        releaseError instanceof Error
          ? releaseError.message
          : "Release update blocked. Ensure prerequisites are completed or refresh lecturer access.";
      setReleaseMessage(message);
    }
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
      setRosterMessage("Roster student saved.");
      await loadAdminData();
    } catch {
      setRosterMessage("Could not save roster student. Lecturer access may have expired.");
    } finally {
      setRosterSaving(false);
    }
  };

  const handleGenerateRosterProfileCode = () => {
    const generatedCode = buildRosterProfileCode({
      subjectCode: rosterSubject,
      firstName: rosterFirstName,
      lastName: rosterLastName,
      existing: data.identities,
    });
    setRosterAllocatedNumber(generatedCode);
    setRosterMessage(
      isMrOttoProfile(rosterFirstName, rosterLastName)
        ? `Generated Mr Otto profile code first: ${generatedCode}`
        : `Generated profile code: ${generatedCode}`
    );
  };

  const handleRosterBatchSave = async () => {
    setRosterSaving(true);
    setRosterMessage("");

    try {
      const studentsBatch = parseRosterRows(rosterBulkInput);
      if (!studentsBatch.length) {
        setRosterMessage("No valid roster rows found.");
        return;
      }
      const preflight = preflightRosterRows(studentsBatch, data.identities);
      if (!preflight.ok) {
        setRosterMessage(`Preflight blocked import: ${preflight.problems.slice(0, 3).join(" | ")}`);
        return;
      }

      await saveRosterBatch({ students: studentsBatch });
      setRosterBulkInput("");
      setRosterMessage(`${studentsBatch.length} students imported.`);
      await loadAdminData();
    } catch {
      setRosterMessage("Could not import roster batch. Lecturer access may have expired.");
    } finally {
      setRosterSaving(false);
    }
  };

  const handleLegacyCleanup = async () => {
    setRosterCleanupRunning(true);
    setRosterMessage("");
    try {
      const result = await cleanupLegacyDuplicates();
      setRosterMessage(`Legacy cleanup complete. Deactivated ${result.deactivatedCount ?? 0} duplicate identities.`);
      await loadAdminData();
    } catch {
      setRosterMessage("Could not run legacy duplicate cleanup.");
    } finally {
      setRosterCleanupRunning(false);
    }
  };

  const handleToggleIdentityActive = async (
    entry: { subjectCode: SubjectCode; studentCode: string },
    nextActive: boolean
  ) => {
    setIdentityUpdating(true);
    setRosterMessage("");
    try {
      await setIdentityActiveState([entry], nextActive);
      setRosterMessage(`Identity ${nextActive ? "activated" : "deactivated"}.`);
      await loadAdminData();
    } catch {
      setRosterMessage("Could not update identity state.");
    } finally {
      setIdentityUpdating(false);
    }
  };

  const handleReactivateAllIdentities = async () => {
    setIdentityUpdating(true);
    setRosterMessage("");
    try {
      await reactivateAllIdentities();
      setRosterMessage("All identities reactivated.");
      await loadAdminData();
    } catch {
      setRosterMessage("Could not reactivate identities.");
    } finally {
      setIdentityUpdating(false);
    }
  };

  const handleRotateIdentityAccessCode = async () => {
    const [subjectCode, studentCode] = rotationStudentKey.split("::") as [
      SubjectCode | undefined,
      string | undefined,
    ];
    const nextAllocatedNumber = rotationProfileCode.trim().toUpperCase();

    if (!subjectCode || !studentCode || !nextAllocatedNumber) {
      setRosterMessage("Select a learner and enter the new profile code before rotating.");
      return;
    }

    setIdentityUpdating(true);
    setRosterMessage("");
    try {
      const rotated = await rotateIdentityAccessCode({
        subjectCode,
        studentCode,
        nextAllocatedNumber,
      });
      setRotationProfileCode("");
      setRosterMessage(
        `Rotated ${getStudentDisplayName(rotated, rotated.studentCode)} to ${rotated.allocatedNumber}.`
      );
      await loadAdminData();
    } catch (error) {
      setRosterMessage(error instanceof Error ? error.message : "Could not rotate profile code.");
    } finally {
      setIdentityUpdating(false);
    }
  };

  const downloadIdentityAudit = async (format: "md" | "csv") => {
    setIdentityAuditExporting(true);
    setRosterMessage("");
    try {
      const audit = await exportIdentityAudit(identityAuditSubject);
      const generatedAt = Date.now();
      const content =
        format === "md"
          ? buildIdentityAuditMarkdown({ ...audit, generatedAt })
          : buildIdentityAuditCsv({ ...audit, generatedAt });
      const blob = new Blob([content], {
        type: format === "md" ? "text/markdown;charset=utf-8" : "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `lecturer-identity-audit-${identityAuditSubject}-${new Date(generatedAt)
        .toISOString()
        .slice(0, 10)}.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setRosterMessage(`Lecturer identity audit ${format.toUpperCase()} downloaded.`);
      await loadAdminData();
    } catch (error) {
      setRosterMessage(error instanceof Error ? error.message : "Could not export identity audit.");
    } finally {
      setIdentityAuditExporting(false);
    }
  };

  const handleSupportSave = async () => {
    if (!supportStudentCode || !supportAssessmentId) {
      setSupportMessage("Select a student and assessment first.");
      return;
    }

    setSupportSaving(true);
    setSupportMessage("");

    try {
      await saveSupportAssignment({
        studentCode: supportStudentCode,
        subjectCode: supportSubject,
        assessmentId: supportAssessmentId,
        assetIds: supportAssetIds,
        note: supportNote,
      });
      setSupportMessage(
        supportAssetIds.length
          ? "Support assignment saved."
          : "Support assignment cleared for this gate."
      );
      await loadAdminData();
    } catch {
      setSupportMessage("Could not save support assignment.");
    } finally {
      setSupportSaving(false);
    }
  };

  const applyLowScoreTemplate = () => {
    const template = buildLowScoreSupportTemplate(supportSubject, supportTargetAttempt?.leakCounts);
    setSupportAssetIds(template.assetIds);
    setSupportNote(template.note);
    setSupportMessage("Low-score intervention template loaded. Review and save.");
  };

  const handleUploadSubmit = async () => {
    if (!uploadStudentCode) {
      setUploadMessage("Select a student first.");
      return;
    }
    if (!uploadFiles.length) {
      setUploadMessage("Select at least one file to upload.");
      return;
    }
    if (!uploadAssessmentCode) {
      setUploadMessage("Select an assessment first.");
      return;
    }

    setUploading(true);
    setUploadMessage("");

    try {
      const form = new FormData();
      form.append("studentCode", uploadStudentCode);
      form.append("subjectCode", uploadSubject);
      form.append("assessmentCode", uploadAssessmentCode);
      form.append("uploadKind", uploadKind);
      form.append("note", uploadNote);
      form.append("autoGenerateCorrections", autoGenerateCorrections ? "true" : "false");
      form.append("contentState", uploadTopicContentState);
      uploadFiles.forEach((file) => form.append("files", file));

      const response = await fetch("/api/intervention/uploads", {
        method: "POST",
        body: form,
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        uploads?: ScriptUploadState[];
        missingArtifacts?: string[];
      };

      if (!response.ok) {
        if (
          payload.error === "topic_section_release_blocked_missing_artifacts" &&
          payload.missingArtifacts?.length
        ) {
          throw new Error(
            `Release blocked: missing artifacts -> ${payload.missingArtifacts.join(", ")}`
          );
        }
        throw new Error(payload.error ?? "Upload failed");
      }

      setUploadFiles([]);
      setUploadNote("");
      setUploadMessage(`${payload.uploads?.length ?? 0} file(s) uploaded successfully.`);
      await loadAdminData();
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Upload failed";
      setUploadMessage(message);
    } finally {
      setUploading(false);
    }
  };
  const handleTopicSectionStateChange = async (
    topicCode: string,
    sectionCode: string,
    contentState: TopicContentState,
    subjectCode: SubjectCode = "n5"
  ) => {
    const snapshot = topicSectionSnapshots.find(
      (item) =>
        item.topicCode.toLowerCase() === topicCode.toLowerCase() &&
        item.sectionCode.toUpperCase() === sectionCode.toUpperCase()
    );
    if (contentState === "released" && snapshot && snapshot.missingArtifacts.length > 0) {
      setTopic4StateMessage(
        `Cannot release ${topicCode.toUpperCase()} ${sectionCode}: missing ${snapshot.missingArtifacts.join(", ")}`
      );
      return;
    }
    try {
      setTopic4StateMessage("");
      await setTopicSectionState({ subjectCode, topicCode, sectionCode, contentState });
      setTopic4StateMessage(
        `${topicCode.toUpperCase()} ${sectionCode} state set to ${contentState.replaceAll("_", " ")}.`
      );
      await loadAdminData();
    } catch {
      setTopic4StateMessage("Could not update section state.");
    }
  };
  const handleClearIntegrityHold = async (payload: {
    studentCode: string;
    subjectCode: SubjectCode;
    assessmentId: string;
  }) => {
    setIntegrityClearing(true);
    setReleaseMessage("");
    try {
      await clearIntegrityHold(payload);
      setReleaseMessage("Integrity hold cleared.");
      await loadAdminData();
    } catch (error) {
      setReleaseMessage(
        error instanceof Error ? error.message : "Could not clear integrity hold."
      );
    } finally {
      setIntegrityClearing(false);
    }
  };
  const openSupportForStudent = (studentCode: string, subjectCode: SubjectCode) => {
    const latestAttempt =
      data.attempts
        .filter(
          (attempt) =>
            attempt.studentCode === studentCode && (attempt.subjectCode ?? "n5") === subjectCode
        )
        .sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null;
    const defaultAssessmentId =
      latestAttempt?.assessmentId ?? assessmentsBySubject[subjectCode]?.[0]?.id ?? "";

    setSupportSubject(subjectCode);
    setSupportStudentCode(studentCode);
    setSupportAssessmentId(defaultAssessmentId);
    setActivePanel("support");
    setSupportMessage("Triage context loaded. Apply low-score template then save.");
  };

  const exportStudentSnapshotPdf = (student: StudentSummary) => {
    const profileKey = `${student.studentCode}::${student.subjectCode}`;
    const profile = profilesByStudent.get(profileKey) ?? null;
    const latest = student.latestAttempt;
    const percent = latest?.result?.percent ?? getAttemptPercent(latest);
    const risk = profile ? getRiskTag(profile, latest?.leakCounts) : "watch";
    const learnerName = getStudentDisplayName(student.identity, student.studentCode);
    const topLeak =
      Object.entries(latest?.leakCounts ?? {})
        .sort((a, b) => b[1] - a[1])
        .map(([leak, count]) => `${leak} (${count})`)[0] ?? "No leak profile";

    const html = `<!doctype html><html><head><meta charset="utf-8"/><title>Student Snapshot</title><style>body{font-family:Arial,sans-serif;padding:24px}h1{font-size:20px}table{border-collapse:collapse;width:100%;margin-top:12px}td,th{border:1px solid #ccc;padding:8px;text-align:left}.muted{color:#666;font-size:12px}</style></head><body><h1>Student Snapshot</h1><div class="muted">${new Date().toLocaleString()}</div><table><tr><th>Learner</th><td>${learnerName}</td></tr><tr><th>Student Code</th><td>${student.studentCode}</td></tr><tr><th>Subject</th><td>${student.subjectCode.toUpperCase()}</td></tr><tr><th>Latest Gate</th><td>${latest?.assessmentId ?? "Not submitted"}</td></tr><tr><th>Latest Readiness</th><td>${percent === null ? "No score" : `${percent}%`}</td></tr><tr><th>Risk Tag</th><td>${risk}</td></tr><tr><th>Top Leak</th><td>${topLeak}</td></tr></table></body></html>`;
    const windowRef = window.open("", "_blank", "noopener,noreferrer");
    if (!windowRef) {
      return;
    }
    windowRef.document.open();
    windowRef.document.write(html);
    windowRef.document.close();
    windowRef.focus();
    windowRef.print();
  };

  const downloadRosterProfileCodeHandout = () => {
    const csv = buildRosterProfileCodeCsv(rosterBySubject);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `lecturer-profile-codes-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    setRosterMessage("Lecturer profile code handout downloaded.");
  };

  const printRosterProfileCodeHandout = () => {
    const html = buildRosterProfileCodeHandoutHtml(rosterBySubject);
    const windowRef = window.open("", "_blank", "noopener,noreferrer");
    if (!windowRef) {
      setRosterMessage("Could not open print view. Allow pop-ups, then try again.");
      return;
    }
    windowRef.document.open();
    windowRef.document.write(html);
    windowRef.document.close();
    windowRef.focus();
    windowRef.print();
    setRosterMessage("Lecturer profile code handout opened for printing.");
  };

  const panelButtonClass = (panel: ConsolePanel) =>
    `rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] transition-all duration-150 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
      activePanel === panel
        ? "bg-slate-950 text-amber-300 shadow-md border border-amber-400/40 ring-1 ring-amber-400/30 dark:bg-amber-400 dark:text-slate-950"
        : "bg-white text-slate-600 border border-slate-200/90 hover:bg-slate-100 hover:text-slate-900 dark:bg-zinc-900 dark:text-slate-300 dark:border-zinc-800 dark:hover:bg-zinc-800"
    }`;

  const openConsolePanel = (panel: ConsolePanel) => {
    setActivePanel(panel);
    const hash = `#${consolePanelAnchorByPanel[panel]}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(null, "", hash);
    }
    window.requestAnimationFrame(() => {
      document
        .getElementById("console-panel-stage")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const rosterBySubject = useMemo(
    () => buildRosterProfileCodeGroups(data.identities),
    [data.identities]
  );
  const duplicateAuditCount = data.duplicateAudit?.length ?? 0;
  const inactiveIdentityCount = data.identities.filter((identity) => identity.isActive === false).length;
  const learnerJourneySummary = useMemo(() => {
    const summaryByStudent = new Map<string, { opened: number; gateSubmitted: number; recoveryCompleted: number }>();
    for (const event of data.events) {
      const key = `${event.studentCode}::${event.subjectCode ?? "n5"}`;
      const row = summaryByStudent.get(key) ?? { opened: 0, gateSubmitted: 0, recoveryCompleted: 0 };
      if (event.eventName === "dashboard_opened") row.opened += 1;
      if (event.eventName === "gate_submitted") row.gateSubmitted += 1;
      if (event.eventName === "recovery_completed") row.recoveryCompleted += 1;
      summaryByStudent.set(key, row);
    }
    return Array.from(summaryByStudent.entries())
      .map(([key, value]) => ({ key, ...value }))
      .sort((a, b) => b.gateSubmitted - a.gateSubmitted)
      .slice(0, 8);
  }, [data.events]);

  const kpis = useMemo(
    () => ({
      students: data.identities.length,
      attempts: data.attempts.length,
      activeReleases: data.releases.length,
      supportAssignments: data.supportAssignments.length,
    }),
    [data]
  );
  const cohortHealth = useMemo(() => {
    const submitted = data.attempts.filter((attempt) => Boolean(attempt.submittedAt));
    const avgReadiness =
      submitted.length > 0
        ? Math.round(
            submitted.reduce((sum, attempt) => {
              const percent =
                attempt.result?.percent ??
                (attempt.total ? Math.round(((attempt.score ?? 0) / attempt.total) * 100) : 0);
              return sum + percent;
            }, 0) / submitted.length
          )
        : null;

    const leakTotals = submitted.reduce<Record<string, number>>((accumulator, attempt) => {
      Object.entries(attempt.leakCounts ?? {}).forEach(([leak, count]) => {
        accumulator[leak] = (accumulator[leak] ?? 0) + count;
      });
      return accumulator;
    }, {});
    const topLeakEntry =
      Object.entries(leakTotals).sort((a, b) => b[1] - a[1])[0] ?? null;
    const completionRate =
      data.identities.length > 0
        ? Math.round((submitted.length / data.identities.length) * 100)
        : 0;

    return {
      submittedCount: submitted.length,
      avgReadiness,
      topLeak: topLeakEntry ? `${topLeakEntry[0].replaceAll("_", " ")} (${topLeakEntry[1]})` : "No leak data",
      completionRate,
    };
  }, [data.attempts, data.identities.length]);

  const institutionalMetrics = useMemo(() => {
    let totalLabMs = 0;
    const submitted = data.attempts.filter((a) => Boolean(a.submittedAt));
    for (const attempt of submitted) {
      if (attempt.startedAt && attempt.submittedAt) {
        const duration = Math.max(0, attempt.submittedAt - attempt.startedAt);
        totalLabMs += Math.min(duration, 4 * 60 * 60 * 1000);
      }
    }
    const totalLabHours = Math.round((totalLabMs / (1000 * 60 * 60)) * 10) / 10;
    const avgGateMinutes =
      submitted.length > 0
        ? Math.round((totalLabMs / (submitted.length * 1000 * 60)) * 10) / 10
        : 0;

    const gains: number[] = [];
    for (const student of students) {
      const studentAttempts = data.attempts
        .filter(
          (a) =>
            a.studentCode === student.studentCode &&
            (a.subjectCode ?? "n5") === student.subjectCode &&
            Boolean(a.submittedAt)
        )
        .sort((a, b) => (a.submittedAt ?? a.startedAt) - (b.submittedAt ?? b.startedAt));

      if (studentAttempts.length >= 2) {
        const first = studentAttempts[0];
        const last = studentAttempts[studentAttempts.length - 1];
        const firstPct =
          first.result?.percent ??
          (first.total ? Math.round(((first.score ?? 0) / first.total) * 100) : 0);
        const lastPct =
          last.result?.percent ??
          (last.total ? Math.round(((last.score ?? 0) / last.total) * 100) : 0);
        gains.push(lastPct - firstPct);
      }
    }

    for (const ev of data.events) {
      if (ev.eventName === "recovery_completed" && typeof ev.metadata?.readinessDelta === "number") {
        gains.push(ev.metadata.readinessDelta);
      }
    }

    const avgLearningGain =
      gains.length > 0
        ? Math.round((gains.reduce((sum, g) => sum + g, 0) / gains.length) * 10) / 10
        : null;

    const evaluatedLearners = students.filter((s) => s.latestAttempt?.submittedAt);
    const defendedCount = evaluatedLearners.filter((s) => {
      const pct = s.latestAttempt?.result?.percent ?? getAttemptPercent(s.latestAttempt) ?? 0;
      return pct >= 40;
    }).length;
    const defenseRate =
      evaluatedLearners.length > 0
        ? Math.round((defendedCount / evaluatedLearners.length) * 100)
        : 100;

    return {
      totalLabHours,
      avgGateMinutes,
      avgLearningGain,
      defenseRate,
      defendedCount,
      evaluatedCount: evaluatedLearners.length,
      resubmissionCount: gains.length,
    };
  }, [data.attempts, data.events, students]);
  const contentAudit = data.contentAudit;
  const sourceLedReadiness = contentAudit?.sourceLedGateReadiness ?? [];
  const readySourceLedGates = sourceLedReadiness.filter(
    (row) => row.releaseState === "ready"
  ).length;
  const recentSubmissionTrend = useMemo(() => {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    return Array.from({ length: 7 }).map((_, index) => {
      const dayStart = now - (6 - index) * oneDay;
      const dayEnd = dayStart + oneDay;
      const count = data.attempts.filter(
        (attempt) => (attempt.submittedAt ?? 0) >= dayStart && (attempt.submittedAt ?? 0) < dayEnd
      ).length;
      return { label: new Date(dayStart).toLocaleDateString(), count };
    });
  }, [data.attempts]);
  const filteredReleaseStudents = useMemo(() => {
    const query = releaseSearch.trim().toLowerCase();
    if (!query) {
      return students;
    }
    const scoped = students.filter((student) => {
      const name = getStudentDisplayName(student.identity, student.studentCode).toLowerCase();
      return (
        name.includes(query) ||
        student.studentCode.toLowerCase().includes(query) ||
        student.subjectCode.toLowerCase().includes(query)
      );
    });
    return scoped.sort((left, right) => {
      if (releaseSortBy === "student") {
        return getStudentDisplayName(left.identity, left.studentCode).localeCompare(
          getStudentDisplayName(right.identity, right.studentCode)
        );
      }
      if (releaseSortBy === "readiness") {
        const l = getAttemptPercent(left.latestAttempt) ?? -1;
        const r = getAttemptPercent(right.latestAttempt) ?? -1;
        return r - l;
      }
      const rank = (value: StudentSummary) => {
        const profile = profilesByStudent.get(`${value.studentCode}::${value.subjectCode}`);
        const tag = profile ? getRiskTag(profile, value.latestAttempt?.leakCounts) : "watch";
        return tag === "critical" ? 3 : tag === "at_risk" ? 2 : 1;
      };
      return rank(right) - rank(left);
    });
  }, [profilesByStudent, releaseSearch, releaseSortBy, students]);
  const previousAttemptByStudent = useMemo(() => {
    const map = new Map<string, AttemptState | null>();
    for (const student of students) {
      const attempts = data.attempts
        .filter(
          (attempt) =>
            attempt.studentCode === student.studentCode &&
            (attempt.subjectCode ?? "n5") === student.subjectCode &&
            Boolean(attempt.submittedAt)
        )
        .sort((a, b) => (b.submittedAt ?? b.updatedAt) - (a.submittedAt ?? a.updatedAt));
      map.set(`${student.studentCode}::${student.subjectCode}`, attempts[1] ?? null);
    }
    return map;
  }, [data.attempts, students]);
  const triageQueue = useMemo(() => {
    return students
      .map((student) => {
        const latest = student.latestAttempt;
        const percent = latest?.result?.percent ?? getAttemptPercent(latest);
        const readiness = latest?.result?.readinessBand ?? "not_submitted";
        const isCritical = readiness === "critical" || (percent !== null && percent <= 40);
        const isWatch = !isCritical && percent !== null && percent <= 55;
        const riskLevel = isCritical ? "critical" : isWatch ? "watch" : "stable";

        return {
          student,
          latest,
          percent,
          readiness,
          riskLevel,
          topLeak:
            Object.entries(latest?.leakCounts ?? {})
              .sort((a, b) => b[1] - a[1])
              .map(([leak, count]) => `${leak.replaceAll("_", " ")} (${count})`)[0] ?? "No leak profile",
        };
      })
      .filter((item) => item.riskLevel !== "stable")
      .sort((left, right) => {
        if (left.riskLevel !== right.riskLevel) {
          return left.riskLevel === "critical" ? -1 : 1;
        }
        return (left.percent ?? 999) - (right.percent ?? 999);
      });
  }, [students]);
  const filteredTriageQueue = useMemo(
    () =>
      triageQueue
        .filter((item) =>
          triageRiskFilter === "all" ? true : item.riskLevel === triageRiskFilter
        )
        .filter((item) =>
          triageSubjectFilter === "all"
            ? true
            : item.student.subjectCode === triageSubjectFilter
        )
        .sort((left, right) => {
          const leftKey = `${left.student.studentCode}::${left.student.subjectCode}`;
          const rightKey = `${right.student.studentCode}::${right.student.subjectCode}`;
          const leftPinned = pinnedTriageLearners.includes(leftKey) ? 1 : 0;
          const rightPinned = pinnedTriageLearners.includes(rightKey) ? 1 : 0;
          if (leftPinned !== rightPinned) {
            return rightPinned - leftPinned;
          }
          return 0;
        })
        .slice(0, 12),
    [pinnedTriageLearners, triageQueue, triageRiskFilter, triageSubjectFilter]
  );
  const integrityQueue = useMemo(() => {
    const keys = new Set<string>();
    const rows: Array<{
      studentCode: string;
      subjectCode: SubjectCode;
      learner: string;
      assessmentId: string;
      reason: string;
      createdAt: number;
    }> = [];

    for (const event of data.events) {
      if (
        event.eventName !== "attempt_anomaly_flagged" &&
        event.eventName !== "attempt_submit_blocked_integrity"
      ) {
        continue;
      }
      if (!event.assessmentId || !event.subjectCode) {
        continue;
      }
      const dedupeKey = `${event.studentCode}::${event.subjectCode}::${event.assessmentId}`;
      if (keys.has(dedupeKey)) {
        continue;
      }
      keys.add(dedupeKey);
      const identity = data.identities.find(
        (item) =>
          item.studentCode === event.studentCode && item.subjectCode === event.subjectCode
      );
      rows.push({
        studentCode: event.studentCode,
        subjectCode: event.subjectCode,
        learner: getStudentDisplayName(identity ?? null, event.studentCode),
        assessmentId: event.assessmentId,
        reason:
          event.eventName === "attempt_submit_blocked_integrity"
            ? "Submission blocked by integrity gate"
            : "Suspicious attempt pattern flagged",
        createdAt: event.createdAt,
      });
    }

    return rows.sort((a, b) => b.createdAt - a.createdAt).slice(0, 12);
  }, [data.events, data.identities]);
  const evidenceSummaryCards = useMemo(() => {
    return students
      .map((student) => {
        const studentUploads = data.uploads.filter(
          (upload) =>
            upload.studentCode === student.studentCode && upload.subjectCode === student.subjectCode
        );
        const scriptCount = studentUploads.filter(
          (upload) => upload.uploadKind === "script_photo"
        ).length;
        const memoCount = studentUploads.filter(
          (upload) => upload.uploadKind === "memo_rubric"
        ).length;
        const commentCount = studentUploads.filter(
          (upload) => upload.uploadKind === "lecturer_comment"
        ).length;
        const hasCompleteEvidence = scriptCount > 0 && memoCount > 0;
        const percent = student.latestAttempt?.result?.percent ?? getAttemptPercent(student.latestAttempt);
        const topLeak =
          Object.entries(student.latestAttempt?.leakCounts ?? {})
            .sort((a, b) => b[1] - a[1])
            .map(([leak, count]) => `${leak.replaceAll("_", " ")} (${count})`)[0] ?? "No leak profile";
        const riskPoints =
          (percent === null ? 30 : Math.max(0, 100 - percent)) +
          (hasCompleteEvidence ? 0 : 25) +
          (commentCount > 0 ? 0 : 5);

        return {
          student,
          scriptCount,
          memoCount,
          commentCount,
          hasCompleteEvidence,
          topLeak,
          percent,
          riskPoints,
        };
      })
      .sort((left, right) => right.riskPoints - left.riskPoints)
      .slice(0, 8);
  }, [data.uploads, students]);
  const timelineItems = useMemo(
    () =>
      [...data.events]
        .sort((left, right) => right.createdAt - left.createdAt)
        .slice(0, 12),
    [data.events]
  );
  const yesterdayDigest = useMemo(() => {
    const now = Date.now();
    const yesterday = now - 24 * 60 * 60 * 1000;
    const recent = data.events.filter((event) => event.createdAt >= yesterday);
    const gateSubmitted = recent.filter((event) => event.eventName === "gate_submitted").length;
    const recoveryCompleted = recent.filter(
      (event) => event.eventName === "recovery_completed"
    ).length;
    const issueReported = recent.filter((event) => event.eventName === "issue_reported").length;
    const topicPromotions = recent.filter(
      (event) =>
        event.eventName === "topic_section_state_changed" &&
        String(event.metadata.contentState ?? "") === "released"
    ).length;
    return { gateSubmitted, recoveryCompleted, issueReported, topicPromotions };
  }, [data.events]);
  const uploadAssessmentOptions = useMemo(() => {
    const seeded = semesterAssessmentOptionsBySubject[uploadSubject] ?? [];
    const dynamic = (assessmentsBySubject[uploadSubject] ?? []).map((assessment) => ({
      value: assessment.id,
      label: `${assessment.code} - ${assessment.title}`,
    }));
    const merged = [...seeded, ...dynamic];
    const deduped = merged.filter(
      (item, index) => merged.findIndex((candidate) => candidate.value === item.value) === index
    );
    return deduped;
  }, [assessmentsBySubject, uploadSubject]);
  const uploadTopicInference = useMemo(() => {
    const topic4Section = inferTopic4SectionCode(uploadAssessmentCode);
    if (topic4Section) {
      return { topicCode: TOPIC4_CODE, sectionCode: topic4Section };
    }
    const topic2Section = inferTopic2SectionCode(uploadAssessmentCode);
    if (topic2Section) {
      return { topicCode: "topic2", sectionCode: topic2Section };
    }
    const topic1Section = inferTopic1SectionCode(uploadAssessmentCode);
    if (topic1Section) {
      return { topicCode: "topic1", sectionCode: topic1Section };
    }
    return null;
  }, [uploadAssessmentCode]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("triage_pinned_learners");
      if (raw) {
        setPinnedTriageLearners(JSON.parse(raw) as string[]);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "triage_pinned_learners",
        JSON.stringify(pinnedTriageLearners)
      );
    } catch {}
  }, [pinnedTriageLearners]);

  useEffect(() => {
    if (!uploadAssessmentOptions.length) {
      setUploadAssessmentCode("");
      return;
    }

    setUploadAssessmentCode((current) => {
      if (current && uploadAssessmentOptions.some((assessment) => assessment.value === current)) {
        return current;
      }
      return uploadAssessmentOptions[0].value;
    });
  }, [uploadAssessmentOptions]);
  useEffect(() => {
    if (!uploadTopicInference) {
      setUploadTopicContentState("draft");
      return;
    }
    const key = `${uploadSubject}::${uploadTopicInference.topicCode.toLowerCase()}::${uploadTopicInference.sectionCode.toUpperCase()}`;
    setUploadTopicContentState(topicSectionStatesMap.get(key) ?? "draft");
  }, [topicSectionStatesMap, uploadSubject, uploadTopicInference]);

  const downloadWeeklyReport = async () => {
    setReportLoading(true);
    setReportMessage("");
    try {
      const payload = await fetchOperationalReport();
      const blob = new Blob([payload.markdown], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `weekly-intervention-report-${new Date(payload.generatedAt)
        .toISOString()
        .slice(0, 10)}.md`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setReportMessage("Weekly operational report downloaded.");
    } catch {
      setReportMessage("Could not generate or download report.");
    } finally {
      setReportLoading(false);
    }
  };
  const downloadTopicLifecycleAudit = () => {
    const markdown = buildTopicLifecycleAuditMarkdown({
      snapshots: topicSectionSnapshots.map((item) => ({
        topicCode: item.topicCode,
        sectionCode: item.sectionCode,
        contentState: item.contentState,
        requiredArtifacts: item.requiredArtifacts,
        presentArtifacts: item.presentArtifacts,
        missingArtifacts: item.missingArtifacts,
      })),
      generatedAt: Date.now(),
    });
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `topic-lifecycle-audit-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setTopic4StateMessage("Topic lifecycle audit downloaded.");
  };
  const downloadTopicLifecycleAuditCsv = () => {
    const csv = buildTopicLifecycleAuditCsv({
      snapshots: topicSectionSnapshots.map((item) => ({
        topicCode: item.topicCode,
        sectionCode: item.sectionCode,
        contentState: item.contentState,
        requiredArtifacts: item.requiredArtifacts,
        presentArtifacts: item.presentArtifacts,
        missingArtifacts: item.missingArtifacts,
      })),
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `topic-lifecycle-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setTopic4StateMessage("Topic lifecycle audit CSV downloaded.");
  };

  return (
    <div id="lecturer-console-top" className="mx-auto mt-6 max-w-7xl p-4 sm:p-8">
      <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-600">
          Lecturer Console
        </p>
        <h1 className="mt-3 text-3xl font-black text-slate-900 dark:text-white">
          Release Control and Intervention Operations
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-400">
          This workspace is lecturer-only. Student surfaces do not expose release control,
          roster management, attempt forensics, or support assignment controls.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void downloadWeeklyReport()}
            disabled={reportLoading}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {reportLoading ? "Preparing report..." : "Download Weekly Operational Report"}
          </button>
          {reportMessage ? (
            <span className="self-center text-xs text-slate-500">{reportMessage}</span>
          ) : null}
        </div>
      </div>

            {/* Silicon Valley Top Command Navigation Bar */}
      <nav
        role="tablist"
        aria-label="Lecturer console panels"
        className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-3 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === "overview"}
            className={panelButtonClass("overview")}
            onClick={() => openConsolePanel("overview")}
          >
            <span>Overview</span>
            {filteredTriageQueue.length > 0 ? (
              <span className="ml-1 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-black text-red-500">
                {filteredTriageQueue.length}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === "release"}
            className={panelButtonClass("release")}
            onClick={() => openConsolePanel("release")}
          >
            <span>Release Control</span>
            <span className="ml-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-black text-amber-500">
              {kpis.activeReleases}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === "roster"}
            className={panelButtonClass("roster")}
            onClick={() => openConsolePanel("roster")}
          >
            <span>Roster Review</span>
            <span className="ml-1 rounded-full bg-slate-500/20 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
              {kpis.students}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === "attempts"}
            className={panelButtonClass("attempts")}
            onClick={() => openConsolePanel("attempts")}
          >
            <span>Attempt Inspection</span>
            <span className="ml-1 rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] font-bold text-blue-500">
              {kpis.attempts}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === "leaks"}
            className={panelButtonClass("leaks")}
            onClick={() => openConsolePanel("leaks")}
          >
            <span>Leak Analysis</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === "support"}
            className={panelButtonClass("support")}
            onClick={() => openConsolePanel("support")}
          >
            <span>Resource Release</span>
            <span className="ml-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
              {kpis.supportAssignments}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === "uploads"}
            className={panelButtonClass("uploads")}
            onClick={() => openConsolePanel("uploads")}
          >
            <span>Lecturer Uploads</span>
            <span className="ml-1 rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-500">
              {data.uploads.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activePanel === "content"}
            className={panelButtonClass("content")}
            onClick={() => openConsolePanel("content")}
          >
            <span>Content Traceability</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCompactMode((current) => !current)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800"
          >
            {compactMode ? "Compact: On" : "Compact: Off"}
          </button>
          <button
            type="button"
            onClick={() => void loadAdminData()}
            disabled={refreshing}
            className="rounded-lg border border-slate-300 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-800 disabled:opacity-50"
          >
            {refreshing ? "Syncing..." : "Refresh"}
          </button>
        </div>
      </nav>


      {error ? (
        <div role="alert" aria-live="assertive" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          <div>{error}</div>
          {error.includes("Lecturer PIN") ? (
            <a
              href="/teacher-access?next=/admin"
              className="mt-3 inline-flex rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/30"
            >
              Open Lecturer Access
            </a>
          ) : null}
        </div>
      ) : null}
      {loading ? (
        <div role="status" aria-live="polite" className="mt-6">
          <div className="animate-pulse space-y-3">
            <div className="h-6 w-64 rounded bg-slate-200 dark:bg-zinc-800" />
            <div className="h-20 w-full rounded bg-slate-200 dark:bg-zinc-800" />
            <div className="h-20 w-full rounded bg-slate-200 dark:bg-zinc-800" />
          </div>
        </div>
      ) : null}
      {refreshing && !loading ? (
        <div role="status" aria-live="polite" className="mt-2 text-xs font-medium text-slate-500">Refreshing console data...</div>
      ) : null}
      {lastLoadedAt ? (
        <div className="mt-1 text-xs text-slate-500">
          Console snapshot: {new Date(lastLoadedAt).toLocaleTimeString()}
        </div>
      ) : null}
      {data.storageMode === "memory" ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
          Durable backend persistence is not active. Console data is running in memory fallback mode.
        </div>
      ) : null}

      <div id="console-panel-stage" className="min-h-[52rem] scroll-mt-28">
      {activePanel === "overview" ? (
        <section className="mt-6 space-y-6">
          {/* Institutional Value & Efficacy Briefing */}
      <div className="mt-6 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/40 via-black/40 to-amber-950/20 p-6 shadow-md backdrop-blur-sm dark:border-amber-400/25">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-400">
              Institutional Efficacy & ROI Briefing
            </span>
            <h2 className="mt-1 text-xl font-black text-white">
              Curriculum Mastery & Practice Justification
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-emerald-400/30 bg-emerald-950/60 px-3 py-1 text-xs font-bold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Accreditation Defense Active
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-amber-400/20 bg-black/40 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/80">
              Learning Gain Uplift
            </div>
            <div className="mt-2 text-2xl font-black text-white">
              {institutionalMetrics.avgLearningGain !== null
                ? `+${institutionalMetrics.avgLearningGain}%`
                : "Baseline Mode"}
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {institutionalMetrics.resubmissionCount > 0
                ? `Across ${institutionalMetrics.resubmissionCount} recovery cycles`
                : "Initial gate benchmarks active"}
            </p>
          </div>

          <div className="rounded-xl border border-amber-400/20 bg-black/40 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/80">
              Guided Lab Hours
            </div>
            <div className="mt-2 text-2xl font-black text-white">
              {institutionalMetrics.totalLabHours} hrs
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {institutionalMetrics.avgGateMinutes} min avg time-on-task
            </p>
          </div>

          <div className="rounded-xl border border-amber-400/20 bg-black/40 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/80">
              ICASS Defense Rate
            </div>
            <div className="mt-2 text-2xl font-black text-white">
              {institutionalMetrics.defenseRate}%
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {institutionalMetrics.defendedCount} of {institutionalMetrics.evaluatedCount} learners &ge; 40%
            </p>
          </div>

          <div className="rounded-xl border border-amber-400/20 bg-black/40 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300/80">
              Gestalt Alignment
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400">
              5 Pillars
            </div>
            <p className="mt-1 text-xs text-slate-300">
              CAT &bull; NATED &bull; NCV/QCTO
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <button
          type="button"
          onClick={() => openConsolePanel("roster")}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-amber-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
            <span>Students</span>
            <span className="text-[10px] text-amber-600 opacity-60 group-hover:opacity-100 transition">&rarr; Roster</span>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
            {kpis.students}
          </div>
          <p className="mt-1 text-xs text-slate-500">Rostered learners across active streams</p>
        </button>
        <button
          type="button"
          onClick={() => openConsolePanel("attempts")}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-amber-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
            <span>Attempts</span>
            <span className="text-[10px] text-amber-600 opacity-60 group-hover:opacity-100 transition">&rarr; Inspect</span>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
            {kpis.attempts}
          </div>
          <p className="mt-1 text-xs text-slate-500">Submitted gates & practical attempts</p>
        </button>
        <button
          type="button"
          onClick={() => openConsolePanel("release")}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-amber-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
            <span>Active Releases</span>
            <span className="text-[10px] text-amber-600 opacity-60 group-hover:opacity-100 transition">&rarr; Control</span>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
            {kpis.activeReleases}
          </div>
          <p className="mt-1 text-xs text-slate-500">Student-specific assessment releases</p>
        </button>
        <button
          type="button"
          onClick={() => openConsolePanel("support")}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-amber-400 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
            <span>Support Assignments</span>
            <span className="text-[10px] text-amber-600 opacity-60 group-hover:opacity-100 transition">&rarr; Support</span>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
            {kpis.supportAssignments}
          </div>
          <p className="mt-1 text-xs text-slate-500">Active remedial study prescriptions</p>
        </button>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900/40 dark:bg-blue-950/20">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">
            Cohort Completion
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {cohortHealth.completionRate}%
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {cohortHealth.submittedCount} submitted attempts from {data.identities.length} rostered learners.
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
            Average Readiness
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {cohortHealth.avgReadiness === null ? "--" : `${cohortHealth.avgReadiness}%`}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Mean of submitted locked-gate readiness percentages.
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">
            Top Cohort Leak
          </div>
          <div className="mt-2 text-lg font-black text-slate-900 dark:text-white">
            {cohortHealth.topLeak}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Highest recurring leak across submitted attempts.
          </p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
          7-Day Submission Trend
        </div>
        <div className="grid gap-2 sm:grid-cols-7">
          {recentSubmissionTrend.map((day) => (
            <div
              key={day.label}
              className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs dark:border-zinc-800"
            >
              <div className="font-semibold text-slate-500">{day.label}</div>
              <div className="mt-1 text-xl font-black text-slate-900 dark:text-white">
                {day.count}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50 p-5 dark:border-violet-900/40 dark:bg-violet-950/20">
        <div className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700 dark:text-violet-300">
          What Changed Since Yesterday
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs dark:border-violet-900/40 dark:bg-zinc-950">
            Gate submissions: <strong>{yesterdayDigest.gateSubmitted}</strong>
          </div>
          <div className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs dark:border-violet-900/40 dark:bg-zinc-950">
            Recovery done: <strong>{yesterdayDigest.recoveryCompleted}</strong>
          </div>
          <div className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs dark:border-violet-900/40 dark:bg-zinc-950">
            Issues reported: <strong>{yesterdayDigest.issueReported}</strong>
          </div>
          <div className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs dark:border-violet-900/40 dark:bg-zinc-950">
            Topic promotions: <strong>{yesterdayDigest.topicPromotions}</strong>
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.15fr,0.85fr]">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/40 dark:bg-red-950/20">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-red-700 dark:text-red-300">
              Rapid Triage Queue
            </div>
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {filteredTriageQueue.length} flagged learners
            </div>
          </div>
          <div className="mb-3 flex flex-wrap gap-2">
            {(["all", "critical", "watch"] as const).map((risk) => (
              <button
                key={risk}
                type="button"
                aria-pressed={triageRiskFilter === risk}
                onClick={() => setTriageRiskFilter(risk)}
                className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                  triageRiskFilter === risk
                    ? "bg-slate-900 text-white"
                    : "border border-slate-300 bg-white text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-300"
                }`}
              >
                {risk}
              </button>
            ))}
            {(["all", "n5", "n6", "cat"] as const).map((subject) => (
              <button
                key={subject}
                type="button"
                aria-pressed={triageSubjectFilter === subject}
                onClick={() => setTriageSubjectFilter(subject)}
                className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                  triageSubjectFilter === subject
                    ? "bg-amber-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-300"
                }`}
              >
                {subject}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {filteredTriageQueue.length ? (
              filteredTriageQueue.map((item) => (
                <div
                  key={`${item.student.studentCode}-${item.student.subjectCode}`}
                  className="rounded-lg border border-red-200 bg-white px-3 py-3 text-xs dark:border-red-900/40 dark:bg-zinc-950"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {getStudentDisplayName(item.student.identity, item.student.studentCode)}
                    </div>
                    <span
                      className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${
                        item.riskLevel === "critical"
                          ? "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {item.riskLevel}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-600 dark:text-slate-300">
                    {(item.student.subjectCode ?? "n5").toUpperCase()} ·{" "}
                    {item.percent === null ? "No submitted score" : `${item.percent}%`} (
                    {item.readiness})
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {data.attempts
                      .filter(
                        (attempt) =>
                          attempt.studentCode === item.student.studentCode &&
                          (attempt.subjectCode ?? "n5") === item.student.subjectCode &&
                          Boolean(attempt.submittedAt)
                      )
                      .sort((a, b) => (b.submittedAt ?? 0) - (a.submittedAt ?? 0))
                      .slice(0, 7)
                      .map((attempt) => {
                        const attemptPercent = attempt.result?.percent ?? getAttemptPercent(attempt);
                        const trend = getRiskTrendLabel(attemptPercent);
                        return (
                          <span
                            key={`${attempt.assessmentId}-${attempt.updatedAt}`}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${
                              trend === "improving"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                                : trend === "stagnant"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                                  : trend === "declining"
                                    ? "bg-red-100 text-red-800 dark:bg-red-950/30 dark:text-red-300"
                                    : "bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-slate-300"
                            }`}
                          >
                            {attemptPercent === null ? "no data" : `${attemptPercent}%`}
                          </span>
                        );
                      })}
                  </div>
                  <div className="mt-1 text-slate-500 dark:text-slate-400">{item.topLeak}</div>
                  <button
                    type="button"
                    onClick={() =>
                      setPinnedTriageLearners((current) => {
                        const key = `${item.student.studentCode}::${item.student.subjectCode}`;
                        return current.includes(key)
                          ? current.filter((entry) => entry !== key)
                          : [...current, key];
                      })
                    }
                    className="mt-2 rounded-lg border border-amber-300 px-2 py-1 font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-900/30"
                  >
                    {pinnedTriageLearners.includes(
                      `${item.student.studentCode}::${item.student.subjectCode}`
                    )
                      ? "Unpin Learner"
                      : "Pin Learner"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openSupportForStudent(item.student.studentCode, item.student.subjectCode)
                    }
                    className="mt-2 rounded-lg border border-red-300 px-2 py-1 font-semibold text-red-800 hover:bg-red-100 dark:border-red-700 dark:text-red-300 dark:hover:bg-red-900/30"
                  >
                    Open In Support Assignment
                  </button>
                  <button
                    type="button"
                    onClick={() => exportStudentSnapshotPdf(item.student)}
                    className="ml-2 mt-2 rounded-lg border border-slate-300 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-300 dark:hover:bg-zinc-900"
                  >
                    Export Snapshot (PDF)
                  </button>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-red-300 px-3 py-4 text-xs text-slate-600 dark:border-red-800 dark:text-slate-300">
                No learners match the selected triage filters.
              </div>
            )}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
            Evidence Summary
          </div>
          <details className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.14em] text-slate-700 dark:text-slate-200">
              Evidence cards
            </summary>
            <div className="mb-1 mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
            {evidenceSummaryCards.length ? (
              evidenceSummaryCards.map((card) => (
                <div
                  key={`${card.student.studentCode}-${card.student.subjectCode}`}
                  className="rounded-lg border border-slate-200 px-3 py-3 text-xs dark:border-zinc-800"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    {getStudentDisplayName(card.student.identity, card.student.studentCode)}
                  </div>
                  <div className="mt-1 text-slate-500">
                    {card.student.subjectCode.toUpperCase()} ·{" "}
                    {card.percent === null ? "No score" : `${card.percent}%`}
                  </div>
                  <div className="mt-1 text-slate-600 dark:text-slate-300">
                    Scripts {card.scriptCount} · Memo/Rubric {card.memoCount} · Comments{" "}
                    {card.commentCount}
                  </div>
                  <div className="mt-1 text-slate-500">Top leak: {card.topLeak}</div>
                  <div className="mt-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Priority score: {card.riskPoints}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-xs text-slate-500 dark:border-zinc-700">
                No upload evidence summary available yet.
              </div>
            )}
            </div>
          </details>
          <div className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
            Intervention Timeline
          </div>
          <details className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.14em] text-slate-700 dark:text-slate-200">
              Timeline events
            </summary>
            <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
            {timelineItems.length ? (
              timelineItems.map((event) => (
                <div
                  key={event.id}
                  className="rounded-lg border border-slate-200 px-3 py-3 text-xs dark:border-zinc-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {event.eventName.replaceAll("_", " ")}
                    </span>
                    <span className="text-slate-500">
                      {new Date(event.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="mt-1 text-slate-600 dark:text-slate-300">
                    {event.studentCode} · {(event.subjectCode ?? "n/a").toUpperCase()} ·{" "}
                    {event.actor}
                  </div>
                  {event.assessmentId ? (
                    <div className="mt-1 text-slate-500">Gate: {event.assessmentId}</div>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-xs text-slate-500 dark:border-zinc-700">
                No intervention events logged yet.
              </div>
            )}
            </div>
          </details>
        </div>
      </div>
        </section>
      ) : null}

      {activePanel === "release" ? (
        <section className={`mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 ${compactMode ? "text-xs" : ""}`}>
          {releaseMessage ? (
            <div className="border-b border-slate-200 px-4 py-3 text-sm text-slate-600 dark:border-zinc-800 dark:text-slate-300">
              {releaseMessage}
            </div>
          ) : null}
          <div className="border-b border-slate-200 px-4 py-4 dark:border-zinc-800">
            <div className="text-xs font-black uppercase tracking-[0.16em] text-red-700 dark:text-red-300">
              Integrity Queue
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Last updated: {lastLoadedAt ? new Date(lastLoadedAt).toLocaleTimeString() : "--"}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Release is blocked for these learners until lecturer integrity review is completed.
            </p>
            <div className="mt-3">
              <input
                value={releaseSearch}
                onChange={(event) => setReleaseSearch(event.target.value)}
                placeholder="Search learner, code, or stream"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => { setReleaseSortBy("student"); }} className="rounded-full border border-slate-300 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em]">
                Sort: Student
              </button>
              <button type="button" onClick={() => { setReleaseSortBy("readiness"); }} className="rounded-full border border-slate-300 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em]">
                Sort: Readiness
              </button>
              <button type="button" onClick={() => { setReleaseSortBy("risk"); }} className="rounded-full border border-slate-300 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em]">
                Sort: Risk
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setTriageRiskFilter("critical");
                  setTriageSubjectFilter("n5");
                  setReleaseSearch("n5");
                }}
                className="rounded-full border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900"
              >
                Preset: Critical N5
              </button>
              <button
                type="button"
                onClick={() => {
                  setTriageRiskFilter("watch");
                  setTriageSubjectFilter("n6");
                  setReleaseSearch("n6");
                }}
                className="rounded-full border border-blue-300 bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-900"
              >
                Preset: Watch N6
              </button>
              <button
                type="button"
                onClick={() => {
                  setTriageRiskFilter("all");
                  setTriageSubjectFilter("all");
                  setReleaseSearch("");
                }}
                className="rounded-full border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-700"
              >
                Reset Presets
              </button>
            </div>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {integrityQueue.length ? (
                integrityQueue.map((item) => (
                  <div
                    key={`${item.studentCode}-${item.subjectCode}-${item.assessmentId}`}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-xs text-red-900 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-200"
                  >
                    <div className="font-bold">{item.learner}</div>
                    <div className="mt-1 uppercase">
                      {item.subjectCode} • {item.assessmentId}
                    </div>
                    <div className="mt-1">{item.reason}</div>
                    <div className="mt-2">
                      {(() => {
                        const ageHours = Math.floor(
                          (Date.now() - item.createdAt) / (1000 * 60 * 60)
                        );
                        const overdue = ageHours >= 24;
                        return (
                          <span
                            className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                              overdue
                                ? "bg-red-200 text-red-900 dark:bg-red-950/40 dark:text-red-300"
                                : "bg-amber-200 text-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
                            }`}
                          >
                            SLA {overdue ? "overdue" : "<24h"} ({ageHours}h)
                          </span>
                        );
                      })()}
                    </div>
                    <button
                      type="button"
                      disabled={integrityClearing}
                      aria-describedby={`integrity-hint-${item.studentCode}-${item.assessmentId}`}
                      onClick={() =>
                        window.confirm(
                          `Clear integrity hold for ${item.learner} (${item.assessmentId})?`
                        )
                          ? void handleClearIntegrityHold({
                              studentCode: item.studentCode,
                              subjectCode: item.subjectCode,
                              assessmentId: item.assessmentId,
                            })
                          : undefined
                      }
                      className="mt-2 rounded-md border border-red-300 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-zinc-950 dark:hover:bg-red-900/30"
                    >
                      {integrityClearing ? "Clearing..." : "Clear Hold"}
                    </button>
                    <p
                      id={`integrity-hint-${item.studentCode}-${item.assessmentId}`}
                      className="mt-1 text-[10px] text-red-800/80 dark:text-red-300/80"
                    >
                      Use only after lecturer review is complete.
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
                  No integrity holds in the current queue.
                </div>
              )}
            </div>
          </div>
          <div className="space-y-2 p-3 md:hidden">
            {filteredReleaseStudents.map((student) => {
              const percent = getAttemptPercent(student.latestAttempt);
              const previousAttempt =
                previousAttemptByStudent.get(`${student.studentCode}::${student.subjectCode}`) ??
                null;
              const previousPercent = getAttemptPercent(previousAttempt);
              return (
                <div
                  key={`mobile-${student.studentCode}-${student.subjectCode}`}
                  className="rounded-lg border border-slate-200 px-3 py-3 text-xs dark:border-zinc-800"
                >
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {getStudentDisplayName(student.identity, student.studentCode)}
                  </div>
                  <div className="mt-1 text-slate-500">
                    {student.subjectCode.toUpperCase()} • Latest: {percent ?? "--"}%
                  </div>
                  <div className="text-slate-500">
                    Previous: {previousPercent ?? "--"}%
                  </div>
                </div>
              );
            })}
          </div>
          <table className="hidden min-w-full text-sm md:table">
            <thead className="bg-slate-50 dark:bg-zinc-950">
              <tr>
                <th className="px-4 py-3 text-left">Student</th>
                <th className="px-4 py-3 text-left">Subject</th>
                <th className="px-4 py-3 text-left">Current Release</th>
                <th className="px-4 py-3 text-left">Latest Readiness</th>
                <th className="px-4 py-3 text-left">Previous</th>
                <th className="px-4 py-3 text-left">Risk</th>
                <th className="px-4 py-3 text-left">Top Leaks</th>
                <th className="px-4 py-3 text-left">Support</th>
                <th className="px-4 py-3 text-left">Change Gate</th>
              </tr>
            </thead>
            <tbody>
              {filteredReleaseStudents.map((student) => {
                const assessments = assessmentsBySubject[student.subjectCode] ?? [];
                const currentReleaseId =
                  student.release?.releasedAssessmentId ?? assessments[0]?.id ?? "";
                const completedAssessmentIds =
                  completedAssessmentsByStudent[
                    `${student.studentCode}::${student.subjectCode}`
                  ] ?? new Set<string>();
                const percent = getAttemptPercent(student.latestAttempt);
                const readiness = student.latestAttempt?.result?.readinessBand ?? "not_submitted";
                const topLeak = Object.entries(student.latestAttempt?.leakCounts ?? {})
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 2)
                  .map(([leak, count]) => `${leak.replaceAll("_", " ")} (${count})`)
                  .join(", ");
                const profile = profilesByStudent.get(
                  `${student.studentCode}::${student.subjectCode}`
                );
                const previousAttempt =
                  previousAttemptByStudent.get(`${student.studentCode}::${student.subjectCode}`) ??
                  null;
                const previousPercent = getAttemptPercent(previousAttempt);
                const riskTag = profile
                  ? getRiskTag(profile, student.latestAttempt?.leakCounts)
                  : null;
                const focusedPath = profile
                  ? buildFocusedLearningPath(profile, riskTag ?? "watch")
                  : [];

                return (
                  <tr
                    key={`${student.studentCode}-${student.subjectCode}`}
                    className="border-t border-slate-200 dark:border-zinc-800"
                  >
                    <td className="px-4 py-4 font-semibold text-slate-900 dark:text-white">
                      {getStudentDisplayName(student.identity, student.studentCode)}
                    </td>
                    <td className="px-4 py-4 uppercase">{student.subjectCode}</td>
                    <td className="px-4 py-4">{currentReleaseId || "Not set"}</td>
                    <td className="px-4 py-4">
                      {percent === null ? "No submission" : `${percent}% (${readiness})`}
                    </td>
                    <td className="px-4 py-4">
                      {previousPercent === null
                        ? "No previous"
                        : `${previousPercent}% (${percent === null ? "--" : `${percent - previousPercent >= 0 ? "+" : ""}${percent - previousPercent}`})`}
                    </td>
                    <td className="px-4 py-4">
                      {riskTag ? (
                        <div>
                          <span
                            className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${
                              riskTag === "critical"
                                ? "bg-red-100 text-red-800 dark:bg-red-950/30 dark:text-red-300"
                                : riskTag === "at_risk"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                                  : "bg-blue-100 text-blue-800 dark:bg-blue-950/30 dark:text-blue-300"
                            }`}
                          >
                            {riskTag}
                          </span>
                          {focusedPath[0] ? (
                            <div className="mt-1 max-w-xs text-[11px] text-slate-500">
                              {focusedPath[0]}
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        "No profile"
                      )}
                    </td>
                    <td className="px-4 py-4">{topLeak || "No leak data"}</td>
                    <td className="px-4 py-4">{student.supportCount || 0}</td>
                    <td className="px-4 py-4">
                      <select
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
                        value={currentReleaseId}
                        onChange={(event) =>
                          void handleReleaseChange(
                            student.studentCode,
                            student.subjectCode,
                            event.target.value
                          )
                        }
                      >
                        {assessments.map((assessment) => {
                          const missingPrerequisites =
                            assessment.requiresCompletionOf?.filter(
                              (requiredGate) =>
                                !completedAssessmentIds.has(requiredGate)
                            ) ?? [];
                          const isLockedByProgression =
                            missingPrerequisites.length > 0 &&
                            assessment.id !== currentReleaseId;

                          return (
                            <option
                              key={assessment.id}
                              value={assessment.id}
                              disabled={isLockedByProgression}
                              title={
                                isLockedByProgression
                                  ? `Locked until: ${missingPrerequisites.join(", ")}`
                                  : "Available"
                              }
                            >
                              {assessment.code} - {assessment.title}
                              {isLockedByProgression
                                ? ` [Locked: ${missingPrerequisites.join(", ")}]`
                                : ""}
                            </option>
                          );
                        })}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : null}

      {activePanel === "roster" ? (
        <section className="mt-6 grid gap-8 lg:grid-cols-[0.9fr,1.1fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Roster Manager
            </h2>
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
              Duplicate identity groups detected: <strong>{duplicateAuditCount}</strong>
              {" "}| Inactive identities: <strong>{inactiveIdentityCount}</strong>
            </div>
            <div className="space-y-4">
              <select
                value={rosterSubject}
                onChange={(event) => setRosterSubject(event.target.value as SubjectCode)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="cat">CAT</option>
                <option value="n5">N5</option>
                <option value="n6">N6</option>
              </select>
              <input
                value={rosterFirstName}
                onChange={(event) => setRosterFirstName(event.target.value)}
                placeholder="Name or surname"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                value={rosterLastName}
                onChange={(event) => setRosterLastName(event.target.value)}
                placeholder="Surname (optional)"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                value={rosterAllocatedNumber}
                onChange={(event) => setRosterAllocatedNumber(event.target.value)}
                placeholder="Allocated number"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <button
                type="button"
                onClick={handleGenerateRosterProfileCode}
                className="w-full rounded-lg border border-amber-300 bg-amber-50 px-5 py-3 text-sm font-black uppercase tracking-[0.14em] text-amber-900 hover:bg-amber-100 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200 dark:hover:bg-amber-950/40"
              >
                Generate Profile Code
              </button>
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
                  Batch import
                </div>
                <p className="mb-3 text-xs text-slate-500">
                  One line per student:
                  <br />
                  <span className="font-mono">subjectCode,allocatedNumber,name[,surname]</span>
                </p>
                <textarea
                  value={rosterBulkInput}
                  onChange={(event) => setRosterBulkInput(event.target.value)}
                  placeholder={"cat,CAT01,Karabelo\nn5,N501,Bohlokwa\nn6,N601,Nhlapho"}
                  className="min-h-40 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                />
                <button
                  type="button"
                  onClick={() => void handleRosterBatchSave()}
                  disabled={rosterSaving}
                  className="mt-3 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {rosterSaving ? "Importing..." : "Import Batch"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleLegacyCleanup()}
                  disabled={rosterCleanupRunning}
                  className="mt-3 w-full rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-bold text-amber-900 hover:bg-amber-50 disabled:opacity-50 dark:border-amber-900/40 dark:bg-zinc-950 dark:text-amber-200 dark:hover:bg-amber-950/20"
                >
                  {rosterCleanupRunning ? "Cleaning..." : "Deactivate Legacy Duplicates"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleReactivateAllIdentities()}
                  disabled={identityUpdating}
                  className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:hover:bg-zinc-900"
                >
                  {identityUpdating ? "Updating..." : "Reactivate All Identities"}
                </button>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
                    Rotate Profile Code
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Lecturer-only reset for compromised or incorrect profile codes. The stable
                    student code stays unchanged and the audit trail records the rotation.
                  </p>
                  <select
                    value={rotationStudentKey}
                    onChange={(event) => setRotationStudentKey(event.target.value)}
                    className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <option value="">Select learner</option>
                    {data.identities
                      .slice()
                      .sort(sortProfileCodesWithMrOttoFirst)
                      .map((identity) => (
                        <option
                          key={`${identity.subjectCode}::${identity.studentCode}`}
                          value={`${identity.subjectCode}::${identity.studentCode}`}
                        >
                          {identity.subjectCode.toUpperCase()} -{" "}
                          {getStudentDisplayName(identity, identity.studentCode)} (
                          {identity.studentCode})
                        </option>
                      ))}
                  </select>
                  <input
                    value={rotationProfileCode}
                    onChange={(event) => setRotationProfileCode(event.target.value.toUpperCase())}
                    placeholder="New profile code"
                    className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase dark:border-zinc-700 dark:bg-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => void handleRotateIdentityAccessCode()}
                    disabled={identityUpdating || !rotationStudentKey || !rotationProfileCode.trim()}
                    className="mt-3 w-full rounded-lg bg-amber-500 px-4 py-2 text-sm font-black uppercase tracking-[0.12em] text-slate-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    Rotate Code
                  </button>
                </div>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
                    Identity Audit Export
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Downloads the lecturer register and matching lifecycle events for rotation,
                    override, activation, and export review.
                  </p>
                  <select
                    value={identityAuditSubject}
                    onChange={(event) =>
                      setIdentityAuditSubject(event.target.value as SubjectCode | "all")
                    }
                    className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <option value="all">All subjects</option>
                    <option value="cat">CAT</option>
                    <option value="n5">N5</option>
                    <option value="n6">N6</option>
                  </select>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => void downloadIdentityAudit("md")}
                      disabled={identityAuditExporting}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-slate-900 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                    >
                      Export MD
                    </button>
                    <button
                      type="button"
                      onClick={() => void downloadIdentityAudit("csv")}
                      disabled={identityAuditExporting}
                      className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      Export CSV
                    </button>
                  </div>
                </div>
              </div>
              {rosterMessage ? (
                <div className="text-sm text-slate-500">{rosterMessage}</div>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Profile Access Codes
            </h2>
            <p className="mb-4 text-sm text-slate-500">
              Lecturer-only list. Give each learner only their own profile code.
            </p>
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={printRosterProfileCodeHandout}
                className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-black uppercase tracking-[0.12em] text-slate-900 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:hover:bg-zinc-900"
              >
                Print Handout
              </button>
              <button
                type="button"
                onClick={downloadRosterProfileCodeHandout}
                className="rounded-lg bg-slate-900 px-4 py-3 text-sm font-black uppercase tracking-[0.12em] text-white hover:bg-slate-800"
              >
                Download CSV
              </button>
            </div>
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
                            {getStudentDisplayName(student, student.studentCode)}
                          </div>
                          <div className="text-xs text-slate-500">
                            {student.allocatedNumber} / {student.studentCode}
                          </div>
                          <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                            {student.isActive === false ? "inactive" : "active"}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleIdentityActive(
                                { subjectCode: student.subjectCode, studentCode: student.studentCode },
                                student.isActive === false
                              )
                            }
                            disabled={identityUpdating}
                            className="mt-2 rounded-md border border-slate-300 px-2 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-900"
                          >
                            {student.isActive === false ? "Activate" : "Deactivate"}
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-500 dark:border-zinc-700">
                        No roster entries.
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Learner Journey Summary</h2>
        <p className="mt-1 text-sm text-slate-500">Recent activity footprint per learner: dashboard opens, gate submissions, and recovery completions.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-zinc-800">
                <th className="py-2 pr-4 font-medium">Learner</th>
                <th className="py-2 pr-4 font-medium">Dashboard Opens</th>
                <th className="py-2 pr-4 font-medium">Gate Submitted</th>
                <th className="py-2 font-medium">Recovery Completed</th>
              </tr>
            </thead>
            <tbody>
              {learnerJourneySummary.map((row) => (
                <tr key={row.key} className="border-b border-slate-100 dark:border-zinc-900">
                  <td className="py-2 pr-4">{row.key}</td>
                  <td className="py-2 pr-4">{row.opened}</td>
                  <td className="py-2 pr-4">{row.gateSubmitted}</td>
                  <td className="py-2">{row.recoveryCompleted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {activePanel === "attempts" ? (
        <section className="mt-6 grid gap-8 lg:grid-cols-[1.05fr,0.95fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 grid gap-3 md:grid-cols-2">
              <select
                value={attemptSubjectFilter}
                onChange={(event) =>
                  setAttemptSubjectFilter(event.target.value as SubjectCode | "all")
                }
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="all">All subjects</option>
                <option value="cat">CAT</option>
                <option value="n5">N5</option>
                <option value="n6">N6</option>
              </select>
              <input
                value={attemptStudentFilter}
                onChange={(event) => setAttemptStudentFilter(event.target.value)}
                placeholder="Filter by student code or name"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>

            <div className="max-h-[34rem] overflow-y-auto">
              <table className="min-w-full text-sm">
                <thead className="sticky top-0 bg-slate-50 dark:bg-zinc-950">
                  <tr>
                    <th className="px-3 py-2 text-left">Student</th>
                    <th className="px-3 py-2 text-left">Gate</th>
                    <th className="px-3 py-2 text-left">Readiness</th>
                    <th className="px-3 py-2 text-left">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAttempts.map((attempt) => {
                    const subjectCode = attempt.subjectCode ?? "n5";
                    const identity =
                      data.identities.find(
                        (item) =>
                          item.studentCode === attempt.studentCode &&
                          item.subjectCode === subjectCode
                      ) ?? null;
                    const key = `${attempt.studentCode}::${subjectCode}::${attempt.assessmentId}::${attempt.updatedAt}`;
                    const percent = getAttemptPercent(attempt);

                    return (
                      <tr
                        key={key}
                        className={`cursor-pointer border-t border-slate-200 dark:border-zinc-800 ${
                          selectedAttemptKey === key ? "bg-amber-50 dark:bg-amber-950/20" : ""
                        }`}
                        onClick={() => setSelectedAttemptKey(key)}
                      >
                        <td className="px-3 py-3">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {getStudentDisplayName(identity, attempt.studentCode)}
                          </div>
                          <div className="text-xs text-slate-500">
                            {subjectCode.toUpperCase()} / {attempt.studentCode}
                          </div>
                        </td>
                        <td className="px-3 py-3">{attempt.assessmentId}</td>
                        <td className="px-3 py-3">
                          {percent === null
                            ? "Not submitted"
                            : `${percent}% (${attempt.result?.readinessBand ?? "unknown"})`}
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-500">
                          {new Date(attempt.updatedAt).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Attempt Detail
            </h2>
            {selectedAttempt ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
                  <div className="text-sm text-slate-500">Assessment</div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {selectedAttempt.assessmentId}
                  </div>
                  <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {selectedAttempt.studentCode} / {(selectedAttempt.subjectCode ?? "n5").toUpperCase()}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
                  <div className="text-sm text-slate-500">Readiness</div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {selectedAttempt.result?.readinessBand ?? "unknown"}
                  </div>
                  <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    Score {selectedAttempt.score ?? 0} / {selectedAttempt.total ?? 0}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
                  <div className="mb-2 text-sm text-slate-500">Top leaks</div>
                  <div className="space-y-2">
                    {Object.entries(selectedAttempt.leakCounts ?? {})
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 5)
                      .map(([leak, count]) => (
                        <div
                          key={leak}
                          className="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-zinc-950"
                        >
                          <span className="font-semibold">{leak.replaceAll("_", " ")}</span>{" "}
                          ({count})
                        </div>
                      ))}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
                  <div className="mb-2 text-sm text-slate-500">Deductions</div>
                  {(selectedAttempt.result?.deductions ?? []).length ? (
                    <div className="space-y-2">
                      {selectedAttempt.result?.deductions.map((item) => (
                        <div
                          key={item.code}
                          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/20 dark:text-red-300"
                        >
                          {item.label}: -{item.points}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-slate-500">No deduction entries.</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-500">
                Select an attempt from the table to inspect leak and readiness details.
              </div>
            )}
          </div>
        </section>
      ) : null}

      {activePanel === "leaks" ? (
        <section className="mt-6 grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Leak Density
              </h2>
              <select
                value={leakSubjectFilter}
                onChange={(event) =>
                  setLeakSubjectFilter(event.target.value as SubjectCode | "all")
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="all">All subjects</option>
                <option value="cat">CAT</option>
                <option value="n5">N5</option>
                <option value="n6">N6</option>
              </select>
            </div>
            <div className="space-y-3">
              {leakTotals.leaks.length ? (
                leakTotals.leaks.slice(0, 12).map(([leak, total]) => (
                  <div key={leak}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {leak.replaceAll("_", " ")}
                      </span>
                      <span className="text-slate-500">{total}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-zinc-800">
                      <div
                        className="h-2 rounded-full bg-amber-500"
                        style={{
                          width: `${Math.max(
                            6,
                            Math.round((total / (leakTotals.leaks[0]?.[1] ?? 1)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-500">No leak data available.</div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Readiness Distribution
            </h2>
            <div className="space-y-3">
              {leakTotals.readiness.length ? (
                leakTotals.readiness.map(([band, count]) => (
                  <div
                    key={band}
                    className="rounded-xl border border-slate-200 px-4 py-3 dark:border-zinc-800"
                  >
                    <div className="text-xs font-bold uppercase tracking-[0.14em] text-amber-600">
                      {band}
                    </div>
                    <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                      {count}
                    </div>
                    <div className="text-xs text-slate-500">attempts</div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-slate-500">No readiness data available.</div>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {activePanel === "support" ? (
        <section className="mt-6 grid gap-8 lg:grid-cols-[0.9fr,1.1fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Release Learner Resources
            </h2>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
              Lecturer-only resource release. Students see these assets only when you release them here or when their readiness reaches 85%.
            </p>
            <p className="mb-4 text-[11px] text-slate-500 dark:text-slate-400">
              Last updated: {lastLoadedAt ? new Date(lastLoadedAt).toLocaleTimeString() : "--"}
            </p>
            <div className="space-y-4">
              <select
                value={supportSubject}
                onChange={(event) => setSupportSubject(event.target.value as SubjectCode)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="cat">CAT</option>
                <option value="n5">N5</option>
                <option value="n6">N6</option>
              </select>

              <input
                value={supportStudentSearch}
                onChange={(event) => setSupportStudentSearch(event.target.value)}
                placeholder="Search student by name/code/number"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />

              <select
                value={supportStudentCode}
                onChange={(event) => setSupportStudentCode(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              >
                {supportStudents.map((student) => (
                  <option key={student.studentCode} value={student.studentCode}>
                    {getStudentDisplayName(student, student.studentCode)} ({student.allocatedNumber})
                  </option>
                ))}
              </select>

              <select
                value={supportAssessmentId}
                onChange={(event) => setSupportAssessmentId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              >
                {supportAssessments.map((assessment) => (
                  <option key={assessment.id} value={assessment.id}>
                    {assessment.code} - {assessment.title}
                  </option>
                ))}
              </select>

              <textarea
                value={supportNote}
                onChange={(event) => setSupportNote(event.target.value)}
                placeholder="Lecturer note explaining why these resources are released."
                className="min-h-32 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-200">
                <div className="font-bold uppercase tracking-[0.14em]">
                  Intervention Snapshot
                </div>
                <div className="mt-1">
                  Latest readiness:{" "}
                  {supportTargetPercent === null ? "No submitted attempt" : `${supportTargetPercent}%`}
                  {supportTargetAttempt?.result?.readinessBand
                    ? ` (${supportTargetAttempt.result.readinessBand})`
                    : ""}
                </div>
                <div className="mt-1">
                  Top leaks:{" "}
                  {Object.entries(supportTargetAttempt?.leakCounts ?? {})
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3)
                    .map(([leak, count]) => `${leak.replaceAll("_", " ")} (${count})`)
                    .join(", ") || "No leak profile"}
                </div>
                <button
                  type="button"
                  onClick={applyLowScoreTemplate}
                  className="mt-3 rounded-lg border border-blue-300 px-3 py-2 text-xs font-bold hover:bg-blue-100 dark:border-blue-700 dark:hover:bg-blue-900/30"
                >
                  Apply Low-Score Template
                </button>
                {supportTargetIsLowScore ? (
                  <div className="mt-2 text-[11px] font-semibold text-red-700 dark:text-red-300">
                    Critical band detected. Include screenshot evidence requirements in the support note.
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => void handleSupportSave()}
                disabled={supportSaving}
                className="w-full rounded-lg bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {supportSaving ? "Saving..." : "Release Selected Resources"}
              </button>
              {supportMessage ? <div className="text-sm text-slate-500">{supportMessage}</div> : null}
            </div>

            <div className="mt-6">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-amber-600">
                Current Resource Releases ({supportAssignmentsForSubject.length})
              </h3>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {supportAssignmentsForSubject.length ? (
                  supportAssignmentsForSubject.map((assignment) => {
                    const identity =
                      data.identities.find(
                        (item) =>
                          item.studentCode === assignment.studentCode &&
                          item.subjectCode === assignment.subjectCode
                      ) ?? null;

                    return (
                      <button
                        type="button"
                        key={`${assignment.studentCode}::${assignment.subjectCode}::${assignment.assessmentId}`}
                        onClick={() => {
                          setSupportSubject(assignment.subjectCode);
                          setSupportStudentCode(assignment.studentCode);
                          setSupportAssessmentId(assignment.assessmentId);
                          setSupportAssetIds(assignment.assetIds);
                          setSupportNote(assignment.note ?? "");
                        }}
                        className="w-full rounded-xl border border-slate-200 px-3 py-3 text-left text-sm hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-950"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {getStudentDisplayName(identity, assignment.studentCode)}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {assignment.assessmentId} · {assignment.assetIds.length} assets
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-500 dark:border-zinc-700">
                    No lecturer-released resources for this subject yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Resource Tab Picks
            </h2>
            <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
              {supportAssets.map((asset) => {
                const checked = supportAssetIds.includes(asset.id);
                return (
                  <label
                    key={asset.id}
                    className={`block rounded-xl border px-4 py-3 text-sm ${
                      checked
                        ? "border-amber-400 bg-amber-50 dark:border-amber-500 dark:bg-amber-950/20"
                        : "border-slate-200 dark:border-zinc-800"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => {
                          setSupportAssetIds((current) => {
                            if (event.target.checked) {
                              return Array.from(new Set([...current, asset.id]));
                            }
                            return current.filter((item) => item !== asset.id);
                          });
                        }}
                        className="mt-1 h-4 w-4 rounded border-slate-300"
                      />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {asset.shortLabel}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {asset.kind.toUpperCase()} - {asset.format.toUpperCase()}
                        </div>
                        <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                          {asset.description}
                        </div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="mt-4 text-xs text-slate-500">
              Selected assets: {supportAssetIds.length}
            </div>
          </div>
        </section>
      ) : null}

      {activePanel === "uploads" ? (
        <section className="mt-6 grid gap-8 lg:grid-cols-[0.95fr,1.05fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Lecturer Upload Console
            </h2>
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
              Upload marked script photos, memos/rubrics, lecturer comments, and leak-tag files by subject stream and student.
            </p>
            <details className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
              <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.14em] text-slate-700 dark:text-slate-200">
                Topic 1 + 2 Upload Task Matrix
              </summary>
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead>
                    <tr className="text-left text-slate-500">
                      <th className="px-2 py-1">Code</th>
                      <th className="px-2 py-1">Label</th>
                      <th className="px-2 py-1">Topic</th>
                      <th className="px-2 py-1">Section</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topicTaskCatalogN5.map((task) => (
                      <tr key={task.code} className="border-t border-slate-200 dark:border-zinc-800">
                        <td className="px-2 py-1 font-mono">{task.code}</td>
                        <td className="px-2 py-1">{task.label}</td>
                        <td className="px-2 py-1 uppercase">{task.topic}</td>
                        <td className="px-2 py-1">{task.section}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
            <div className="mb-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-zinc-700 dark:bg-zinc-950">
                <div className="font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-300">
                  Step 1
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  Upload semester marks first using `Assessment: Semester Marks` and `Kind: Semester Marks`.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-zinc-700 dark:bg-zinc-950">
                <div className="font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-300">
                  Step 2
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  Upload correction packs for `task_1`, `task_2`, and `task_3` with Word/PDF/video notes.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-zinc-700 dark:bg-zinc-950">
                <div className="font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-300">
                  Step 3
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  Upload question bank archive files, then add File Management and OneNote drill packs.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <select
                value={uploadSubject}
                onChange={(event) => setUploadSubject(event.target.value as SubjectCode)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="cat">CAT</option>
                <option value="n5">N5</option>
                <option value="n6">N6</option>
              </select>

              <select
                value={uploadStudentCode}
                onChange={(event) => setUploadStudentCode(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              >
                {uploadStudents.map((student) => (
                  <option key={student.studentCode} value={student.studentCode}>
                    {getStudentDisplayName(student, student.studentCode)} ({student.allocatedNumber})
                  </option>
                ))}
              </select>

              <select
                value={uploadAssessmentCode}
                onChange={(event) => setUploadAssessmentCode(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              >
                {uploadAssessmentOptions.length ? (
                  uploadAssessmentOptions.map((assessment) => (
                    <option key={assessment.value} value={assessment.value}>
                      {assessment.label}
                    </option>
                  ))
                ) : (
                  <option value="">No assessments configured</option>
                )}
              </select>
              {uploadTopicInference ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
                  <div className="font-bold uppercase tracking-[0.12em]">Topic Content State</div>
                  <div className="mt-1">
                    {uploadTopicInference.topicCode.toUpperCase()} {uploadTopicInference.sectionCode}
                  </div>
                  <select
                    value={uploadTopicContentState}
                    onChange={(event) =>
                      setUploadTopicContentState(event.target.value as TopicContentState)
                    }
                    className="mt-2 w-full rounded-md border border-amber-300 bg-white px-3 py-2 text-xs dark:border-amber-700 dark:bg-zinc-900"
                  >
                    <option value="draft">Draft</option>
                    <option value="ready_for_review">Ready for Review</option>
                    <option value="released">Released</option>
                  </select>
                  <div className="mt-2 text-[11px]">
                    Release requires: {TOPIC4_REQUIRED_ARTIFACTS.join(", ")}
                  </div>
                </div>
              ) : null}

              <select
                value={uploadKind}
                onChange={(event) =>
                  setUploadKind(event.target.value as ScriptUploadState["uploadKind"])
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="script_photo">Script photo</option>
                <option value="memo_rubric">Memo / rubric</option>
                <option value="lecturer_comment">Lecturer comment</option>
                <option value="leak_tags">Leak tags</option>
                <option value="semester_review">Semester task review / correction</option>
                <option value="semester_marks">Semester marks</option>
                <option value="question_bank_archive">Question bank / archive</option>
                <option value="other">Other</option>
              </select>

              <textarea
                value={uploadNote}
                onChange={(event) => setUploadNote(event.target.value)}
                placeholder="Notes for this upload (class context, intervention remarks, quality flags)."
                className="min-h-24 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />

              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.pdf,.docx,.txt,.csv,.md"
                onChange={(event) => setUploadFiles(Array.from(event.target.files ?? []))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
              <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={autoGenerateCorrections}
                  onChange={(event) => setAutoGenerateCorrections(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span>
                  <span className="block font-semibold">Assessment Pack Ingest (Recommended)</span>
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                    Auto-generate correction guide and archive rationale from uploaded source files.
                  </span>
                </span>
              </label>

              <button
                type="button"
                onClick={() => void handleUploadSubmit()}
                disabled={uploading}
                className="w-full rounded-lg bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {uploading ? "Uploading..." : "Upload Files"}
              </button>
              {uploadMessage ? (
                <div className="text-sm text-slate-500">{uploadMessage}</div>
              ) : null}
              {uploadFiles.length ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-300">
                  Selected: {uploadFiles.map((file) => file.name).join(", ")}
                </div>
              ) : null}
              {topic4StateMessage ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-slate-300">
                  {topic4StateMessage}
                </div>
              ) : null}
              <button
                type="button"
                onClick={downloadTopicLifecycleAudit}
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-800"
              >
                Download Topic Lifecycle Audit (MD)
              </button>
              <button
                type="button"
                onClick={downloadTopicLifecycleAuditCsv}
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-800"
              >
                Download Topic Lifecycle Audit (CSV)
              </button>
              <button
                type="button"
                onClick={async () => {
                  const template = "assessment_code,upload_kind,expected_file\\ntask_3,semester_review,Task_3_Correction.docx";
                  try {
                    await navigator.clipboard.writeText(template);
                    setUploadMessage("Task 3 upload template copied.");
                  } catch {
                    setUploadMessage("Could not copy Task 3 template.");
                  }
                }}
                className="w-full rounded-lg border border-amber-300 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-amber-900 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900/30"
              >
                Copy Task 3 Template
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
              Recent Uploads
            </h2>
            <div className="mb-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-amber-600">
                Topic Lifecycle Board
              </div>
              {readyTopicPackages.length ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-200">
                  <div className="font-bold uppercase tracking-[0.12em]">Package-ready</div>
                  <div className="mt-1">
                    {readyTopicPackages.map((item) => `${item.topicCode.toUpperCase()} ${item.sectionCode}`).join(", ")}
                  </div>
                </div>
              ) : null}
              {topicSectionSnapshots.length ? (
                topicSectionSnapshots.map((section) => (
                  <div
                    key={`${section.topicCode}-${section.sectionCode}`}
                    className="rounded-lg border border-slate-200 px-3 py-3 text-xs dark:border-zinc-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {section.topicCode.toUpperCase()} {section.sectionCode}
                      </div>
                      <span className="rounded-full border border-slate-300 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em]">
                        {section.contentState.replaceAll("_", " ")}
                      </span>
                    </div>
                    <div className="mt-1 text-slate-500">
                      Missing: {section.missingArtifacts.length ? section.missingArtifacts.join(", ") : "none"}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void handleTopicSectionStateChange(
                            section.topicCode,
                            section.sectionCode,
                            "draft",
                            section.subjectCode
                          )
                        }
                        className="rounded-md border border-slate-300 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
                      >
                        Draft
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleTopicSectionStateChange(
                            section.topicCode,
                            section.sectionCode,
                            "ready_for_review",
                            section.subjectCode
                          )
                        }
                        className="rounded-md border border-blue-300 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-800"
                      >
                        Ready
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleTopicSectionStateChange(
                            section.topicCode,
                            section.sectionCode,
                            "released",
                            section.subjectCode
                          )
                        }
                        className="rounded-md border border-emerald-300 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-800"
                      >
                        Release
                      </button>
                      {section.contentState === "released" ? (
                        <button
                          type="button"
                          onClick={() => {
                            openConsolePanel("support");
                            setSupportSubject("n5");
                            const topicAssessmentId = getTopicSectionSupportAssessmentId(
                              section.topicCode,
                              section.sectionCode
                            );
                            setSupportAssessmentId(
                              topicAssessmentId
                            );
                            const key = `${section.topicCode.toLowerCase()}::${section.sectionCode.toUpperCase()}`;
                            const strictKeywords = strictTopicAssetKeywordMap[key] ?? [];
                            const suggestedAssets = getSubjectAssets("n5")
                              .filter((asset) => {
                                const label = `${asset.shortLabel} ${asset.description}`.toLowerCase();
                                if (!strictKeywords.length) {
                                  return false;
                                }
                                return strictKeywords.every((keyword) =>
                                  label.includes(keyword.toLowerCase())
                                );
                              })
                              .map((asset) => asset.id)
                              .slice(0, 6);
                            setSupportAssetIds(suggestedAssets);
                            setSupportNote(
                              `Auto-link remediation: assign worked example first for ${section.topicCode.toUpperCase()} ${section.sectionCode}, then run challenge test evidence cycle.`
                            );
                            setSupportMessage(
                              `${section.topicCode.toUpperCase()} ${section.sectionCode} support shortcut loaded. ${
                                suggestedAssets.length
                                  ? `${suggestedAssets.length} strict-matched assets preselected.`
                                  : "No strict asset match found; upload/map worked asset first."
                              }`
                            );
                          }}
                          className="rounded-md border border-amber-300 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900"
                        >
                          Open Support Shortcut
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 px-3 py-3 text-xs text-slate-500 dark:border-zinc-700">
                  No topic-scoped uploads detected yet.
                </div>
              )}
            </div>
            <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="text-xs font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-200">
                Topic Release Log
              </div>
              <div className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-1 text-xs">
                {topicStateEvents.length ? (
                  topicStateEvents.map((event) => (
                    <div key={event.id} className="rounded border border-slate-200 px-2 py-2 dark:border-zinc-800">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {(event.metadata.topicCode as string | undefined)?.toUpperCase() ?? "TOPIC"}{" "}
                        {event.metadata.sectionCode as string | undefined}
                        {" -> "}{String(event.metadata.contentState ?? "draft").replaceAll("_", " ")}
                      </div>
                      <div className="text-slate-500">{new Date(event.createdAt).toLocaleString()} • {event.actor}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-slate-500">No topic section state changes recorded yet.</div>
                )}
              </div>
            </div>
            <div className="max-h-[40rem] space-y-3 overflow-y-auto pr-1">
              {filteredUploads.length ? (
                filteredUploads.map((upload) => (
                  <div
                    key={upload.id}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm dark:border-zinc-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {upload.originalFileName}
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-700 dark:bg-zinc-950 dark:text-slate-200">
                        {getUploadKindLabel(upload.uploadKind)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {upload.subjectCode.toUpperCase()} · {upload.studentCode} · {upload.assessmentCode}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {new Date(upload.uploadedAt).toLocaleString()} · {(upload.sizeBytes / 1024).toFixed(1)} KB
                    </div>
                    {upload.note ? (
                      <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-zinc-950 dark:text-slate-300">
                        {upload.note}
                      </div>
                    ) : null}
                    <a
                      href={`/api/intervention/uploads/${upload.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-slate-200 dark:hover:bg-zinc-800"
                    >
                      Open File
                    </a>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-500 dark:border-zinc-700">
                  No uploads found for this subject/student filter.
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {activePanel === "content" ? (
        <section className="mt-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
                Assessments
              </div>
              <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                {contentAudit?.totals.assessments ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
                Explicit Plans
              </div>
              <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                {contentAudit?.totals.explicitPlans ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
                Missing Mapping
              </div>
              <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                {contentAudit?.totals.missingMappingAssessments ?? 0}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-amber-600">
                Missing Files
              </div>
              <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                {contentAudit?.totals.missingFileAssessments ?? 0}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900/40 dark:bg-zinc-900">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
                  Source-Led Gate Readiness
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Release status for N5/N6 generated gates across source evidence, artifacts, DOCX, marking, Cypress, and mobile coverage.
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-black text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                {readySourceLedGates}/{sourceLedReadiness.length} ready
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 dark:bg-zinc-950">
                  <tr>
                    <th className="px-3 py-3 text-left">Gate</th>
                    <th className="px-3 py-3 text-left">Subject</th>
                    <th className="px-3 py-3 text-left">Evidence</th>
                    <th className="px-3 py-3 text-left">Contracts</th>
                    <th className="px-3 py-3 text-left">QA</th>
                    <th className="px-3 py-3 text-left">State</th>
                  </tr>
                </thead>
                <tbody>
                  {sourceLedReadiness.map((row) => (
                    <tr key={`${row.subjectCode}-${row.gateId}`} className="border-t border-slate-200 dark:border-zinc-800">
                      <td className="px-3 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{row.gateId}</div>
                        <div className="text-xs text-slate-500">{row.gateTitle}</div>
                      </td>
                      <td className="px-3 py-3 uppercase">{row.subjectCode}</td>
                      <td className="px-3 py-3">
                        {row.sourceClassified && row.sourceReproducible ? "Classified + reproducible" : "Blocked"}
                      </td>
                      <td className="px-3 py-3">
                        {row.artifactGenerated && row.docxContractReady && row.markingContractReady ? "Ready" : "Blocked"}
                      </td>
                      <td className="px-3 py-3">
                        {row.cypressCovered && row.mobileA11yCovered ? "Covered" : "Needs Cypress"}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2 py-1 text-[11px] font-bold uppercase tracking-[0.16em] ${
                            row.releaseState === "ready"
                              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                          }`}
                        >
                          {row.releaseState}
                        </span>
                        {row.blockers.length ? (
                          <div className="mt-1 text-[11px] text-slate-500">
                            {row.blockers.join(", ")}
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/30 dark:bg-amber-950/20">
            <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">
              Topic 1 Wave 1 Module Map
            </h3>
            <p className="mt-2 text-sm text-amber-900 dark:text-amber-200">
              Section order is locked to the Codex integration pack for release consistency.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {topic1Wave1Modules.map((module) => (
                <div
                  key={module.moduleId}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-3 text-xs text-slate-700 dark:border-amber-900/40 dark:bg-zinc-950 dark:text-slate-200"
                >
                  <div className="font-black uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">
                    {module.sectionCode}
                  </div>
                  <div className="mt-1 font-semibold">{module.title}</div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {module.nextAction}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.15fr,0.85fr]">
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 dark:bg-zinc-950">
                  <tr>
                    <th className="px-3 py-3 text-left">Assessment</th>
                    <th className="px-3 py-3 text-left">Subject</th>
                    <th className="px-3 py-3 text-left">Plan Mode</th>
                    <th className="px-3 py-3 text-left">Mapped</th>
                    <th className="px-3 py-3 text-left">Status</th>
                    <th className="px-3 py-3 text-left">Missing</th>
                  </tr>
                </thead>
                <tbody>
                  {(contentAudit?.assessmentAudits ?? []).map((audit) => {
                    const missingCount =
                      audit.missingSourceAssetIds.length +
                      audit.missingRemediationAssetIds.length +
                      audit.missingEvidenceIds.length +
                      audit.missingAssetFiles.length;
                    const mappedCount =
                      audit.sourceAssetIds.length +
                      audit.remediationAssetIds.length +
                      audit.evidenceIds.length;

                    return (
                      <tr
                        key={audit.assessmentId}
                        className="border-t border-slate-200 dark:border-zinc-800"
                      >
                        <td className="px-3 py-3">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {audit.assessmentCode}
                          </div>
                          <div className="text-xs text-slate-500">{audit.assessmentTitle}</div>
                        </td>
                        <td className="px-3 py-3 uppercase">{audit.subjectCode}</td>
                        <td className="px-3 py-3">
                          {audit.explicitResourcePlan && audit.explicitEvidencePlan
                            ? "Explicit"
                            : "Auto fallback"}
                        </td>
                        <td className="px-3 py-3">{mappedCount}</td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2 py-1 text-[11px] font-bold uppercase tracking-[0.16em] ${
                              audit.status === "ok"
                                ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                                : audit.status === "missing_file"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                                  : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                            }`}
                          >
                            {audit.status}
                          </span>
                        </td>
                        <td className="px-3 py-3">{missingCount}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-amber-600">
                  Orphaned Assets
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Assets not mapped to any gate source or recovery assignment.
                </p>
                <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
                  {contentAudit?.totals.orphanAssets ?? 0}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-amber-600">
                  Orphaned Evidence
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Evidence extracts not mapped into active gate evidence plans.
                </p>
                <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
                  {contentAudit?.totals.orphanEvidence ?? 0}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-amber-600">
                  Missing Asset Files
                </h3>
                <div className="mt-3 max-h-48 space-y-2 overflow-y-auto text-xs text-slate-600 dark:text-slate-400">
                  {(contentAudit?.missingAssetFiles ?? []).length ? (
                    (contentAudit?.missingAssetFiles ?? []).map((file) => (
                      <div
                        key={`${file.assetId}-${file.path}`}
                        className="rounded-lg border border-dashed border-slate-300 px-3 py-2 dark:border-zinc-700"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {file.assetId}
                        </div>
                        <div>{file.path}</div>
                      </div>
                    ))
                  ) : (
                    <div className="text-sm text-slate-500">No missing asset files detected.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}
      </div>
      <a
        href="#lecturer-console-top"
        className="fixed bottom-5 right-5 z-50 rounded-full border border-amber-300/70 bg-slate-950 px-4 py-3 text-xs font-black uppercase tracking-[0.14em] text-amber-100 shadow-xl shadow-black/30 transition hover:bg-amber-950"
      >
        Back to Top
      </a>
    </div>
  );
}
