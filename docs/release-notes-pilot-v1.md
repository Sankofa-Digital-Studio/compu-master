# Pilot Release Notes (v1)

## Date
- April 21, 2026

## Included Improvements
- API hardening: request IDs, response normalization, CSRF origin checks, CORS headers.
- Access hardening: route protection for student and lecturer pathways.
- Assessment resilience: idempotent submissions, duplicate-submit protection, timeout enforcement.
- Integrity controls: leak identifier generation and anomaly event flags.
- Verification tooling: migration checks, smoke/contract/E2E/load scripts, rollback readiness checks.
- Support operations: issue-report page, student and lecturer quick-start guides.

## Known Limitations
- In-memory rate limiter and idempotency cache reset on process restart.
- Pilot rollout enforcement is environment-driven and must be configured before production rollout.
- Issue reporting currently stores context in intervention events rather than a dedicated ticketing backend.
- Metrics are event-driven; incomplete client telemetry may undercount some behavioral signals.

## Required Configuration Before Pilot
- `TEACHER_ACCESS_PIN_HASH_SHA256`
- `PILOT_COHORT_ENFORCED=true`
- `PILOT_ALLOWED_STUDENT_CODES` and/or `PILOT_ALLOWED_ALLOCATED_NUMBERS`
- `FEATURE_ISSUE_REPORTING_ENABLED=true`

