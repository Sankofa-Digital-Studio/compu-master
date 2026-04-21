import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const dbPath = path.join(process.cwd(), "data", "intervention.db");
const db = new DatabaseSync(dbPath);
const now = Date.now();
const oneHourAgo = now - 60 * 60 * 1000;

const totalEvents =
  (
    db.prepare(
      "SELECT COUNT(*) AS count FROM intervention_events WHERE created_at >= ?"
    ).get(oneHourAgo)
  )?.count ?? 0;

const submissions =
  (
    db.prepare(
      "SELECT COUNT(DISTINCT student_code || ':' || IFNULL(assessment_id,'')) AS count FROM intervention_events WHERE event_name = 'gate_submitted' AND created_at >= ?"
    ).get(oneHourAgo)
  )?.count ?? 0;

const issues =
  (
    db.prepare(
      "SELECT COUNT(*) AS count FROM intervention_events WHERE event_name = 'issue_reported' AND created_at >= ?"
    ).get(oneHourAgo)
  )?.count ?? 0;

const anomalies =
  (
    db.prepare(
      "SELECT COUNT(*) AS count FROM intervention_events WHERE event_name = 'attempt_anomaly_flagged' AND created_at >= ?"
    ).get(oneHourAgo)
  )?.count ?? 0;

const started =
  (
    db.prepare(
      "SELECT COUNT(DISTINCT student_code || ':' || IFNULL(assessment_id,'')) AS count FROM intervention_events WHERE event_name = 'gate_started' AND created_at >= ?"
    ).get(oneHourAgo)
  )?.count ?? 0;

const gradingLatencyRow = db
  .prepare(
    `
      SELECT AVG(CAST(json_extract(metadata_json, '$.elapsedSeconds') AS REAL)) AS avg_elapsed_seconds
      FROM intervention_events
      WHERE event_name = 'gate_submitted' AND created_at >= ?
    `
  )
  .get(oneHourAgo);
const gradingLatencySeconds = Number(gradingLatencyRow?.avg_elapsed_seconds ?? 0);

const completionRate = started > 0 ? Math.min(100, Math.round((submissions / started) * 100)) : 0;
const dropOffRate = started > 0 ? Math.max(0, 100 - completionRate) : 0;

console.log(
  JSON.stringify(
    {
      windowStart: oneHourAgo,
      windowEnd: now,
      totalEvents,
      submissions,
      started,
      completionRatePercent: completionRate,
      dropOffRatePercent: dropOffRate,
      issueReports: issues,
      anomalyFlags: anomalies,
      gradingLatencySeconds: Number(gradingLatencySeconds.toFixed(2)),
    },
    null,
    2
  )
);
