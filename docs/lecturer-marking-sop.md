# Lecturer Marking SOP (Pilot)

## Goal
Run a controlled marking cycle that is consistent, auditable, and fast enough for 48-hour pilot support.

## Lecturer Script
1. Open `Teacher Access` and authenticate with the current lecturer pin.
2. Open `/admin` and confirm learner roster, release state, and recent events.
3. Confirm the active gate before releasing any next gate.
4. Review submitted attempts and dominant leak zones.
5. Assign support assets and note targeted remediation guidance.
6. Only release next gate when readiness and recovery evidence are acceptable.

## Why This Flow
- Controls progression so learners do not skip foundational correction.
- Preserves audit evidence for every release and key intervention.
- Keeps teaching effort focused on highest-impact leak patterns.

## Moderation Rules
- Any override must include a note in intervention support assignment.
- Duplicate submissions are treated as integrity-risk signals and reviewed manually.
- Anomaly flags (`attempt_anomaly_flagged`) require lecturer acknowledgement before progression.

## Student-Facing Explanation (Simple)
- "Finish this gate first."
- "Fix the top leaks shown in your recovery."
- "Then your next gate can be released."

