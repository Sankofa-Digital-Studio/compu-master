# N5/N6 Intervention Stabilization Critic Loop

Date: 2026-05-16  
Scope: N5 Topic 5 first slice, N6 Modules 2-5 source-led gates, production Cypress E2E, N6 live gate surface, marking and leak routing.

## Bundle Completion Notes

| Bundle | Completion state | Evidence | Finding after bundle |
| --- | --- | --- | --- |
| Source classification | Complete for generated N6 pack and live N5/N6 registry surfaces. | `src/data/nated6GateSnippets.json`, `docs/nated6-content-manifest.md`, `scripts/nated6-content-contract.mjs`. | Source references are classified and contract checked, but source folders are not fully reproducible from Git if ignored externally. |
| N5 Topic 5 first slice | Complete for Emerging Tech and ICT Impact gates. | Live N5 gate page, catalog registration, marking contract coverage. | Strong first slice, but remaining Topic 5 groups are still staged rather than fully live. |
| N5 Topic 5 marking | Improved in Bundle 4. | `scripts/nated5-marking-and-leaks.mjs`. | Topic 5 marking now checks scenario-specific wording, returns misconception feedback, readiness band, leak counts, and recommended focus routing. |
| N6 live path | Improved in this pass. | `/n6-gates`, subject-aware navbar, catalog test, Cypress route test. | Last pass had N6 catalog/assets but no dedicated live learner gate route. This pass closes that visibility gap. |
| N6 answer/simulator/security gates | Improved after production E2E intervention. | N6 generated data, content contract, and data-driven Cypress attempt telemetry for Modules 2-5. | Gate data exists and every promoted N6 gate now proves start/submission telemetry; richer interactive simulators remain the next product-depth gap. |
| N6 marking | Improved in Bundle 4. | `scripts/nated6-marking-and-leaks.mjs`. | Last pass added module terms; Bundle 4 makes N6 marking return full intervention output: readiness band, leak counts, recommended focus, and misconception feedback. |
| Production E2E | Improved in this pass. | `cypress/e2e/production-critical.cy.js`, `scripts/run-cypress-e2e.mjs`, `docs/production-e2e-test-report.md`. | E2E now builds fresh production output, checks public routes, redaction, valid access, N6 catalog, N6 live route, N6 attempt telemetry, and teacher visibility. |

## 3-Pass Analysis

| Pass | Question | Weakness found | Improvement applied |
| --- | --- | --- | --- |
| Pass 1: Evidence fidelity | Can every promoted gate point to classified source evidence and lecturer-markable outputs? | N6 gates had classified source evidence, but learner route visibility was indirect through resources and catalog. | Added `/n6-gates` as a learner-facing live gate surface with source clue, CBT task, lecturer evidence, leak code, progression, and excellence layer. |
| Pass 2: System alignment | Does the system route learners, lecturers, and admin tools through the same live contract? | Student nav always showed N5 Gates, even when the active subject was N6. | Made locked student navigation subject-aware so N6 learners see `N6 Gates` and N5 learners see `N5 Gates`. |
| Pass 3: Learning risk | Does marking catch real misconception patterns rather than only completion behavior? | N6 marking rewarded generic long explanations and evidence count without checking module-specific language. | Added per-module required terms and recovery paths for formula recovery, answer building, command simulation, and security prevention. |

## Bundle 4 Critic Loop

| Pass | Finding after Bundle 4 | Improvement made |
| --- | --- | --- |
| Evidence fidelity | Evidence count alone could still produce a mark without exposing exact wording gaps. | N5/N6 marking now returns `missingScenarioTerms` or `missingModuleTerms` beside missing evidence. |
| System alignment | N5 and N6 marking outputs were shaped differently, making downstream routing harder to standardize. | Both scripts now return `readinessBand`, `leakCounts`, `recommendedFocus`, `misconceptionFeedback`, and `nextPath`. |
| Learning risk | Topic 5 learners could write a long but generic paragraph and still pass the length check. | Topic 5 live gates now require scenario terms such as emerging technology, ICT, human, ethical, communication, impact, and benefit. |

## Multiperspective Review

| Perspective | What is acceptable now | Remaining risk | Priority |
| --- | --- | --- | --- |
| Systems analyst | N6 gates are visible, catalogued, asset-backed, and tested through a production-mode Cypress runner with individual telemetry submissions for Modules 2-5. | Module 3-5 simulator depth is still thinner than Module 2 practical recovery. | High |
| Lecturer | Gate cards show lecturer evidence and leak identifiers; DOCX lecturer pack remains available. | Lecturer scripts for remaining N5 Topic 5 subgroups need the same depth as the first live slice. | Medium |
| Learner | N6 learners can find their dedicated gate route and follow Guided recovery, Supported application, Independent exam proof progression. | In-app attempt UI still depends on existing exam route patterns; `/n6-gates` is a guided launch page, not a full simulator screen. | High |
| QA/release | Cypress validates route health, N6 catalog, N6 resource delivery, access-code rejection, redaction, teacher access, and N6 telemetry against a fresh production build. | Browser visual assertions are functional, not pixel or accessibility audits. | Medium |
| Security/privacy | Public roster redaction and wrong-code rejection are covered in Cypress; student attempt scope is exercised through valid N6 claim. | Durable identity hardening, rate-limit tuning, and production storage guarantees remain separate rollout work. | High |

## Incomplete Or Missing Features For Stabilized N5/N6 Rollout

| ID | Missing or incomplete feature | Impact | Priority | Suggested bundle execution |
| --- | --- | --- | --- | --- |
| STAB-01 | Complete all remaining N5 Topic 5 source groups beyond Emerging Tech and ICT Impact. | Learners get only the first coherent Topic 5 slice, not the full topic intervention path. | High | Bundle remaining Topic 5 groups in two-gate increments with marking and lecturer script per increment. |
| STAB-02 | Add individual E2E telemetry submissions for N6 Modules 3, 4, and 5. | Completed in the production E2E intervention: every promoted N6 gate now proves start, submit, readiness, and leak identifier telemetry. | Done | Keep as a non-regression requirement in Cypress. |
| STAB-03 | Convert `/n6-gates` from guided launch cards into deeper interactive module simulators where needed. | Module 4 command/system software and Module 5 security would benefit from richer practice controls than static launch cards. | High | Build Module 4 simulator first, then Module 5 risk-prevention gate; reuse the Bundle 4 feedback shape. |
| STAB-04 | Add lecturer DOCX regeneration contract for all new source-led packs. | A stale DOCX pack could drift from live gates. | Medium | Add a script check that compares gate IDs and leak codes inside generated lecturer artifacts. |
| STAB-05 | Add accessibility and mobile viewport E2E checks for `/n5-gates` and `/n6-gates`. | Android/iPhone usability is assumed from responsive CSS but not explicitly guarded. | Medium | Add Cypress viewport matrix and key text-fit assertions. |
| STAB-06 | Move production intervention state to durable managed storage. | Local or temporary intervention data is acceptable for tests but weak for real learner rollout. | Critical | Separate deployment bundle for storage adapter, migration validation, and rollback plan. |
| STAB-07 | Harden identity lifecycle with PIN rotation, audit export, and lecturer override rules. | Current claim boundaries are better, but operational controls need administrative recovery workflows. | High | Implement after durable storage so audit records are reliable. |
| STAB-08 | Add release dashboard status for source-led gate readiness. | Admin users cannot instantly see which gates are source-led, staged, verified, or blocked. | Medium | Add admin readiness table backed by content and marking contracts. |

## Final Critic Finding

Compared with the last pass, this pass moves N6 from generated/catalogued content into a clearer live learner experience and production-style E2E proof. After the production E2E intervention, Modules 2-5 now share the same telemetry evidence. The remaining weakness is product depth: Module 4 command simulation and Module 5 security prevention still need richer learner interaction than guided launch cards.
