import type { SubjectCode } from "@/lib/interventionAttempt";

export type StudentEventPayload = {
  eventName: string;
  studentCode?: string;
  subjectCode?: SubjectCode;
  assessmentId?: string;
  metadata?: Record<string, string | number | boolean>;
};

const PENDING_EVENT_KEY = "cmc-pending-student-events-v1";

function readPendingEvents() {
  if (typeof window === "undefined") {
    return [] as StudentEventPayload[];
  }

  try {
    const raw = window.localStorage.getItem(PENDING_EVENT_KEY);
    if (!raw) {
      return [] as StudentEventPayload[];
    }
    const parsed = JSON.parse(raw) as StudentEventPayload[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [] as StudentEventPayload[];
  }
}

function writePendingEvents(events: StudentEventPayload[]) {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(PENDING_EVENT_KEY, JSON.stringify(events.slice(-60)));
  } catch {
    // Keep telemetry non-blocking.
  }
}

async function postEvent(payload: StudentEventPayload) {
  const response = await fetch("/api/intervention/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    keepalive: true,
  });

  if (!response.ok) {
    throw new Error("event_post_failed");
  }
}

export async function flushPendingStudentEvents() {
  const queue = readPendingEvents();
  if (!queue.length) {
    return;
  }

  const remaining: StudentEventPayload[] = [];
  for (const queued of queue) {
    try {
      await postEvent(queued);
    } catch {
      remaining.push(queued);
    }
  }

  writePendingEvents(remaining);
}

export async function trackStudentEvent(payload: StudentEventPayload) {
  try {
    await flushPendingStudentEvents();
    await postEvent(payload);
  } catch {
    const queue = [...readPendingEvents(), payload];
    writePendingEvents(queue);
  }
}

export async function syncReadinessMapBaseline(
  subjectCode: string,
  studentCode: string,
  selections: Record<string, string>
): Promise<boolean> {
  try {
    await trackStudentEvent({
      eventName: "readiness_map_baseline_recorded",
      studentCode,
      subjectCode: subjectCode as SubjectCode,
      metadata: {
        ...selections,
        recordedAt: Date.now(),
      },
    });
    return true;
  } catch {
    return false;
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    void flushPendingStudentEvents();
  });
}
