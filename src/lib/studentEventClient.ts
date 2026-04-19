import type { SubjectCode } from "@/lib/interventionAttempt";

type StudentEventPayload = {
  eventName: string;
  subjectCode?: SubjectCode;
  assessmentId?: string;
  metadata?: Record<string, string | number | boolean>;
};

export async function trackStudentEvent(payload: StudentEventPayload) {
  try {
    await fetch("/api/intervention/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Non-blocking telemetry path.
  }
}

