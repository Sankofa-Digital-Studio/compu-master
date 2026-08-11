# Sankofa Computer Mastery — Step 0 Baseline Acceptance

**Date:** 7 August 2026  
**Branch:** `sankofa_xciv/step0-baseline-truth`  
**Decision:** Step 0 accepted; Step 1 has not started.

## Outcome

The baseline now distinguishes documented content from learner-releasable content. External source files remain outside Git, generated evidence uses hashes and stable locator IDs, NATED progression is separated from NSC-only ELIM/IED terminology, and incomplete source-led gates cannot enter learner or assessment flows.

| Area | Before | Step 0 result | Release effect |
| --- | --- | --- | --- |
| N5 source-led gates | 30 treated as live despite incomplete Topic 4 evidence | 30 documented, 28 ready, 2 staged | `topic4-section2c` and `topic4-section3a` are withheld |
| N6 source-led gates | Generator output implied live readiness while the textbook pack was absent | 4 documented, 0 ready, 4 staged | Core N6 pathway remains; extra source-led gates are withheld |
| Source inventory | Transient files entered manifests | `desktop.ini`, `~$*`, `Thumbs.db`, and `.DS_Store` are excluded | Stable inventory comparisons |
| Privacy | N5 JSON and Markdown exposed absolute workstation paths | External evidence stores `sourceOrigin`, stable `sourceLocatorId`, size, and SHA-256 hash | No absolute Windows paths in generated N5 data |
| Progression | NATED content reused ELIM labels | Guided recovery → supported application → independent exam proof | ELIM 15 → ELIM 18 → Level 4 → Level 5 → IED remains NSC/CAT-only |
| Build scope | Next inferred `C:\Users\thoso` because of another lockfile | `outputFileTracingRoot` is scoped to this repository | Warning removed; trace boundary is explicit |

## Missing source evidence

| Gate | State | Missing evidence | Action required |
| --- | --- | ---: | --- |
| `topic4-section2c` | Staged | 1 assessment DOCX | Supply and hash the Section 2C challenge source, regenerate, rerun contracts |
| `topic4-section3a` | Staged | 2 primary DOCX files | Supply the guide and worked-example sources, regenerate, rerun contracts |
| `n6-module2-source` | Staged | 11 files | Supply the complete Module 2 source pack |
| `n6-module3-answer-engine` | Staged | 10 files | Supply the complete Module 3 source pack |
| `n6-module4-command-sim` | Staged | 10 files | Supply the complete Module 4 source pack |
| `n6-module5-security` | Staged | 10 files | Supply the complete Module 5 source pack |

## Three-pass analysis

### Pass 1 — Source truth

Verified the repo inventory, external N5 source locations, missing N6 textbook root, manifest references, and generated artifacts. The first implementation assumption—that generated gates were releasable—was rejected. Release state is now calculated from evidence availability.

### Pass 2 — Flow containment

Traced each generated gate into learner pages, assessment builders, task catalogs, and admin presets. Ready-only collections now feed learner and assessment surfaces; all documented gates remain available to internal audit and lecturer artifacts.

### Pass 3 — Adversarial verification

Tested the design against missing environment variables, incomplete source packs, path leakage, transient files, wrong progression labels, contract drift, TypeScript compilation, static generation, and build-root inference. The N5 generator now refuses source degradation without changing the last verified data file.

## Critical loops resolved

1. **Path privacy loop:** absolute source paths were useful locally but unsafe in artifacts. They were replaced by stable locators plus hashes.
2. **False readiness loop:** fallback snippets made incomplete N6 gates look usable. Missing sources now force `staged`, and staged gates are excluded from live flows.
3. **N5 degradation loop:** external Topic 4 files had moved and three remain unavailable. The generator stages affected gates and rejects later runs that lose previously available sources.
4. **Verification loop:** the first Windows aggregate runner could not spawn `npm.cmd`, and initial timeouts were too short for DOCX/build work. Invocation now uses npm's current CLI through Node and realistic per-check bounds.
5. **Build-root loop:** a parent-directory lockfile expanded Next's inferred root. Repository-scoped output tracing removed the warning.

## Verification evidence

| Check | Result |
| --- | --- |
| N5 content contract | Pass — 30 documented, 28 ready, 2 staged |
| N6 content contract | Pass — 4 documented, 0 ready, 4 staged |
| Source-led readiness | Pass |
| N5 marking/leak self-test | Pass — 30 documented gates |
| N6 marking/leak self-test | Pass — 4 documented gates |
| Lecturer DOCX contract | Pass for N5 and N6 |
| Student navigation contract | Pass — 4 route files |
| Student isolation contract | Pass |
| ESLint | Pass |
| Production build | Pass — 37 static pages generated, TypeScript passed, exit code 0 |
| Diff whitespace check | Pass |

## Step 0 acceptance gate

- Source state is explicit and conservative.
- No incomplete generated gate is learner-releasable.
- External evidence is reproducible where live and visibly staged where incomplete.
- NATED and NSC/CAT progression rules are separated.
- Baseline checks are runnable through `npm run verify:baseline` with bounded timeouts.
- Step 1 may begin only after a separate instruction; no Step 1 implementation is included here.
