# Subject Environments

This folder holds isolated subject packs for the education intervention platform.

Architecture rule: one shared-engine platform, multiple isolated-subject environments.

The existing Computer Practice streams remain in the live app. New streams start here as subject packs before Codex wires them into routes, catalogs, data contracts, and deployment.

## Environments

| Environment | Status | Boundary |
| --- | --- | --- |
| Computer Practice N5/N6 and CAT | Live app | Existing `src/app`, `src/lib`, `public/nated5`, `public/nated6`, and `public/cat` surfaces |
| Entrepreneurship and Business Management N6 | Subject pack | `subjects/ebm6` |
| Financial Accounting N4 | Subject pack | `subjects/fan4` |
| NSC Mathematics Grade 12 | Subject pack | `subjects/nscmath12` |

## Promotion Rule

A subject pack can only move into the live app when it has:

- source manifest
- learner HTML
- lecturer guide
- critic-loop/3-pass audit
- marking and leak script
- integration checklist
- contract test
- CBT framing
- examiner-thinking module
- ELIM 15 -> ELIM 18 -> Level 4 -> Level 5 progression

IEB applies only to NSC Mathematics Grade 12 unless explicitly expanded later.
