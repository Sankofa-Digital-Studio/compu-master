# Release and Hotfix Policy

## Branching
- Release hardening branch format: `codex/release-readiness-*`.
- Only `main` is deployable to production.
- Pilot deploys come from a locked release branch merged by PR.

## Freeze Rules
- Feature freeze starts once pilot checklist begins.
- Only P0/P1 defects are allowed after freeze.
- Every fix must include a regression test or an explicit test note.

## Severity and SLA
- `P0`: platform unavailable or data loss risk. Fix immediately, rollback if unresolved in 30 minutes.
- `P1`: core learner/lecturer flow blocked. Hotfix in under 1 hour.
- `P2`: degraded but usable. Fix in under 4 hours.

## Hotfix Flow
1. Branch from `main` as `codex/hotfix-<ticket>`.
2. Add minimal patch plus verification evidence.
3. Open PR with `hotfix` label and mandatory reviewer.
4. Merge to `main`, deploy, and tag release.
5. Back-merge hotfix into active release branch if needed.

## Rollback
- Keep prior production deployment URL and build artifact.
- If P0/P1 persists after one patch attempt, rollback first and continue fix-forward in branch.

## Evidence Required
- Build output (`npm run build`).
- Smoke pass for login/start/submit/result + lecturer release path.
- Incident note in `docs/release-runbook.md`.
