# 48-Hour Pilot Release Runbook

## Preflight
1. `cmd /c npm ci`
2. `cmd /c npm run validate:env`
3. `cmd /c npm run validate:migrations`
4. `cmd /c npm run lint`
5. `cmd /c npm run build`

## Secret Rotation
- Generate a new teacher pin.
- Store only `TEACHER_ACCESS_PIN_HASH_SHA256` in production environment variables.
- Do not store plain `TEACHER_ACCESS_PIN` in production.
- Rotate every pilot cycle or immediately after suspected exposure.

## Rollback
1. Keep previous deployment URL.
2. If P0/P1 issue is unresolved after first hotfix attempt, rollback immediately.
3. Open incident note and continue remediation on hotfix branch.

## Pilot Monitoring
- Track hourly: error rate, assessment completion rate, grading latency.
- Escalation SLA:
- `P1` in under 1 hour.
- `P2` in under 4 hours.
