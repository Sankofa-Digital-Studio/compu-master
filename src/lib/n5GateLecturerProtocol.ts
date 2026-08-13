import type { SubjectCode } from "@/lib/interventionAttempt";

export type N5GateLecturerProtocolPriority = "routine" | "watch" | "urgent" | "integrity_hold";

export type N5GateLecturerProtocolInput = {
  subjectCode: SubjectCode;
  studentCode: string;
  assessmentId: string;
  readinessPercent: number;
  readinessBand: string;
  leakIdentifier: string;
  topLeaks: string[];
  suspiciouslyFast: boolean;
  lowAnswerCoverage: boolean;
  supportAutoAssigned: boolean;
};

export type N5GateLecturerProtocolDecision = {
  eventName: "n5_gate_lecturer_review_required";
  priority: N5GateLecturerProtocolPriority;
  notificationChannel: "lecturer_console_event_queue";
  remediationRequired: boolean;
  releaseRule: string;
  lecturerAction: string;
  studentMessage: string;
  metadata: Record<string, string | number | boolean>;
};

export function buildN5GateLecturerProtocol(
  input: N5GateLecturerProtocolInput
): N5GateLecturerProtocolDecision | null {
  if (input.subjectCode !== "n5") {
    return null;
  }

  const integrityHold = input.suspiciouslyFast || input.lowAnswerCoverage;
  const urgentRemediation = input.readinessBand === "critical" || input.readinessPercent <= 40;
  const watchRemediation = input.readinessPercent < 65 || input.topLeaks.length > 0;
  const priority: N5GateLecturerProtocolPriority = integrityHold
    ? "integrity_hold"
    : urgentRemediation
      ? "urgent"
      : watchRemediation
        ? "watch"
        : "routine";
  const remediationRequired = integrityHold || urgentRemediation || watchRemediation;

  return {
    eventName: "n5_gate_lecturer_review_required",
    priority,
    notificationChannel: "lecturer_console_event_queue",
    remediationRequired,
    releaseRule: integrityHold
      ? "Do not release the next N5 gate until lecturer integrity clearance is recorded."
      : urgentRemediation
        ? "Do not release the next N5 gate until critical recovery is completed and evidence is reviewed."
        : watchRemediation
          ? "Lecturer should review top leaks and confirm the next remediation path before progression."
          : "Learner may progress after normal lecturer release review.",
    lecturerAction: integrityHold
      ? "Open the learner in the lecturer console, review timing/coverage, then clear or hold the attempt."
      : urgentRemediation
        ? "Review auto-assigned support, require correction evidence, and confirm recovery completion."
        : watchRemediation
          ? "Check the leak report, assign focused remediation if needed, and decide whether release is safe."
          : "Confirm the submitted evidence and release the next gate if the pathway is stable.",
    studentMessage: integrityHold
      ? "Your submission needs lecturer review before another gate is released."
      : remediationRequired
        ? "Your gate has been sent to the lecturer queue with a remediation route."
        : "Your gate has been sent to the lecturer queue for normal release review.",
    metadata: {
      protocol: "n5_gate_to_lecturer_v1",
      studentCode: input.studentCode,
      assessmentId: input.assessmentId,
      readinessPercent: input.readinessPercent,
      readinessBand: input.readinessBand,
      leakIdentifier: input.leakIdentifier,
      topLeaks: input.topLeaks.join(", "),
      suspiciouslyFast: input.suspiciouslyFast,
      lowAnswerCoverage: input.lowAnswerCoverage,
      supportAutoAssigned: input.supportAutoAssigned,
      remediationRequired,
      priority,
    },
  };
}
