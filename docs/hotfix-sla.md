# Hotfix SLA Rules (Pilot)

## Priority Targets
- `P1`: respond and patch in under 1 hour.
- `P2`: respond and patch in under 4 hours.

## Decision Rules
- If first patch fails for P1, rollback immediately and continue fix-forward on hotfix branch.
- Every hotfix must include verification evidence (`smoke` at minimum).

## Escalation
- Incident Commander approves rollback or live patch.
- Lecturer liaison communicates outage/workaround status to pilot cohort.

