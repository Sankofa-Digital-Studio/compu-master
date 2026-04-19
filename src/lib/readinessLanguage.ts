import type { AttemptResultSummary } from "@/lib/interventionAttempt";

export function getReadinessPlainLanguage(
  readinessBand: AttemptResultSummary["readinessBand"]
) {
  switch (readinessBand) {
    case "exam_ready":
      return "Maintain control and confirm it under pressure.";
    case "developing":
      return "Close the remaining gaps before the next release.";
    case "unstable":
      return "Do recovery before the next gate.";
    default:
      return "Stop and fix the fundamentals first.";
  }
}
