# Pilot Rollout Control

## Controlled Cohort Enforcement
Set:
- `PILOT_COHORT_ENFORCED=true`
- `PILOT_ALLOWED_STUDENT_CODES=<CSV>` and/or `PILOT_ALLOWED_ALLOCATED_NUMBERS=<CSV>`

When enforced, learner profile claim is blocked for non-cohort users.

## Feature Flags For Risky Modules
- `FEATURE_RISKY_RECOVERY_ENABLED=true|false`
- `FEATURE_SUPPORT_ASSIGNMENTS_ENABLED=true|false`
- `FEATURE_ISSUE_REPORTING_ENABLED=true|false`

## Deployment Rule
- Pilot deploy must only proceed once cohort enforcement and required feature flags are confirmed.

