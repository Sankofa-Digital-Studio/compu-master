# Computer Mastery Project Scope and Incomplete Work Audit

**Date:** 2026-08-06  
**Repository:** `Sankofa_Edu_Labs_Computer_Mastery`  
**Decision:** Conditional no-go for feature expansion. Stabilize the source/content baseline and split oversized modules before adding new learning features.

## 1. Executive decision table

| Area | Current evidence | Verdict | Immediate decision |
|---|---|---:|---|
| Product value | Controlled student identity, lecturer release, CBT gates, leak detection, recovery, support assignment and source traceability are implemented. | Strong differentiator | Preserve the intervention engine; do not rebuild as a generic LMS. |
| Student flow | Access -> dashboard -> active gate -> result/leaks -> recovery -> lecturer release is coherent. | Sound but visually dense | Reduce every learner page to one primary action plus progressive disclosure. |
| Lecturer flow | Roster, releases, intervention, uploads and reporting exist inside a 4,256-line page. | Operational but unmaintainable | Split by daily job and route; preserve one shared API contract. |
| Backend | API surface and SQLite-style store exist, but `interventionStore.ts` is 2,016 lines and deployment durability is not proven. | Pilot-grade | Create repository/service boundaries and prove managed persistence before scale. |
| Content integrity | N5 and N6 marking tests pass, but both source-content contracts fail because referenced source directories/files are absent. | Release blocker | Repair manifests/source packaging before promoting further gates. |
| Verification | Access/navigation and isolation contracts pass. Lint (>60s) and build (>180s) timed out. | Partial only | Add bounded CI jobs and diagnose performance before claiming release readiness. |
| Commercial position | Strong niche in South African NATED/CAT intervention; weak as a broad LMS competitor. | Viable as a specialist layer | Integrate with, rather than duplicate, general classroom/LMS functions. |

## 2. Scope boundary

### Keep in scope

- N5, N6 and CAT/NSC Computer Applications Technology controlled intervention.
- CBT-framed assessment, immediate leak identification, targeted recovery and lecturer-gated progression.
- Lecturer evidence, marking scripts, source provenance and intervention reporting.
- Mobile web/PWA operation for Android and Apple browsers.

### Keep out of scope until the foundation passes

- Generic chat, calendars, class feeds, video meetings, broad content authoring and SIS replacement.
- New subjects inside the same live content bundle. Keep one shared engine with isolated subject packs.
- AI-generated learning paths without verified source coverage and teacher review.
- NSC-only progression labels outside an actual NSC application. ELIM 15, ELIM 18, Level 4, Level 5 and IED progression must be introduced only in the relevant NSC stream; it should not be forced onto NATED N5/N6.

## 3. Incomplete work, grouped and split by backend/front end

| Bundle | Backend (BE) tasks | Frontend (FE) tasks | Acceptance gate | Credit unit |
|---|---|---|---|---:|
| 0. Baseline truth | Restore or deliberately remove missing N5 manifest references; supply/handle the missing N6 `Text_Book`; exclude temp files such as `desktop.ini` and `~$*`; diagnose lint/build duration; document environment requirements. | Add no new UI. Confirm current routes render only after baseline checks pass. | N5/N6 content contracts, lint and build all pass in CI with recorded durations. | 1 |
| 1. Data durability | Extract store interfaces; split students, sessions, attempts, releases, support and uploads; add migrations, transaction tests, backup/restore proof and deployment storage adapter. | Add clear offline/sync/error states only where API contracts require them. | Restart and concurrency tests preserve attempts and audit history; rollback is rehearsed. | 2 |
| 2. Decomposition | Split API orchestration from marking, content registry and persistence; standardize error/result shapes. | Split `admin/page.tsx`, `dashboard/page.tsx`, `exam/page.tsx`, `page.tsx` and `students/page.tsx` into feature modules; establish shared cards, status badges, empty/error states and action bars. | No route page over 500 lines; domain services have focused tests; visual parity snapshots pass. | 2 |
| 3. Learner journey | Expose one server-computed `nextAction` and progression reason; retain CBT/leak routing. | Make Dashboard the learner home after sign-in; one primary CTA; combine duplicate marks/readiness/leak summaries; collapse evidence/rubric/test rules; persistent mobile bottom action. | A first-time learner reaches the correct next task in <=3 actions; 320/375/390/430 px viewport checks pass. | 1 |
| 4. Lecturer cockpit | Add summary endpoints/query filters for roster, release and intervention queues; audit every override. | Replace the monolithic admin page with Overview, Learners, Releases, Interventions, Content and Uploads routes; default Overview to exceptions requiring action. | Lecturer can find a blocked learner and act in <=4 actions; keyboard and screen-reader checks pass. | 2 |
| 5. Content operations | Make one canonical manifest per subject; generate public copies and lecturer packs; validate source hashes, gate IDs, leak IDs and marking coverage. | Lecturer-only readiness matrix for staged/verified/blocked content; never expose manifests or lecturer artifacts as learner cards. | One command regenerates artifacts; zero hand-copied duplicates; drift contract passes. | 2 |
| 6. Production proof | Add rate-limit/idempotency persistence, retention/privacy rules, monitoring and export; bound CI by job. | Add accessibility, offline recovery, slow-network and error-state E2E tests; test Android/iPhone layouts. | WCAG 2.2 AA critical path, production E2E, backup/restore, security and performance budgets pass. | 2 |

**Credit rule:** execute one unit, run its acceptance gate, and stop if it fails. Do not pre-build later bundles. Bundles 1-6 cost 11 relative units after the one-unit baseline; this is prioritization, not a currency quote.

## 4. Layout and logical-flow critique

| Surface | What works | Weakness / redundancy | Recommended user-friendly flow |
|---|---|---|---|
| Landing | Stream/readiness framing establishes purpose. | At 842 lines it mixes marketing, readiness selection, route control and returning-user logic. Multiple concepts compete before sign-in. | New learner: Choose stream -> explain readiness -> Student Access. Returning learner: Continue current task. Lecturer access stays secondary. |
| Student access | Subject lock and identity lifecycle contracts pass. | A 751-line access page carries roster selection, verification, grouping and recovery states together. | Choose/find learner -> verify once -> land directly on Next Action. Show only one recovery path per failure. |
| Dashboard | Readiness, marks, leaks and progression evidence are valuable. | At 2,120 lines it repeats status in priority panels, ribbons, leak report, progression blocks and recovery entry. Lecturer-grade evidence competes with action. | Header: learner + stream. Card 1: Next Action. Card 2: progress/readiness. Card 3: top two leaks. Everything else in History/Details. |
| Exam | Controlled gate, marking and restoration logic are substantial. | 1,380 lines combine runtime state, questions, evidence, result and navigation. High risk under exam pressure. | Preflight -> focused question runner -> review unanswered -> safe submit -> result + one recovery action. |
| N5/N6 gates | Source-led cards and marking/leak identifiers are differentiated value. | Two near-parallel 360-line pages invite drift; N6 still behaves more like guided cards than a deep simulator. | One shared GateLibrary component driven by subject adapters; promote richer simulators only after source contracts pass. |
| Recovery | Leak-driven practice is the product heart. | Dashboard, practice and support surfaces each describe recovery and resources, fragmenting the decision. | One Recovery route owns active prescription; Support contains lecturer-assigned material; Resources contains reference reading. |
| Lecturer admin | Breadth is impressive. | 4,256 lines and anchor navigation create a “control panel” rather than a daily work queue. | Overview exceptions -> Learner detail -> Release/assign/override. Separate content and uploads as operational tools. |
| Global navigation | Role-aware menu and logout are good. | Student Access appears even when a learner is already locked; gate library and active gate can sound equivalent; support/resource terminology is long. | Learner menu: Home, Current task, Recovery, Resources, Help. Lecturer menu: Overview, Learners, Releases, Interventions, Content. |

## 5. Redundant and fragile components

| Finding | Evidence | Consolidation action | Risk if ignored |
|---|---|---|---|
| Monolithic route components | Admin 4,256; dashboard 2,120; exam 1,380; landing 842; students 751 lines. | Feature folders with route shells, hooks, sections and shared domain view-models. | Slow reviews, regressions and expensive agent context. |
| Parallel N5/N6 libraries and gate pages | `n5Intervention.ts` 2,131 lines vs `n6Intervention.ts` 757; gate pages ~360 each. | Shared schema/rendering/marking result contract; subject data remains isolated. | Drift and repeated fixes. |
| Repeated action/status surfaces | Priority panel, progress ribbon, action rail, leak report, progression block and recovery entry overlap. | One `LearnerNextAction` view-model and one visible primary action per page. | Cognitive overload and conflicting guidance. |
| Duplicated generated artifacts | NATED packs/manifests exist in `docs` and `public`; source manifests also list OS/temp files. | Store one source artifact and generate/copy at build/release; exclude temp/system files. | Stale downloads and failing contracts. |
| Store as a “god module” | `interventionStore.ts` is 2,016 lines across several domains. | Repository interfaces plus domain-specific adapters and migration boundary. | Unsafe concurrency and difficult backend replacement. |
| Old plan drift | April report described SQLite and successful release posture; current source contracts fail and build is unproven. | Generate a dated status snapshot from tests rather than editing narrative claims manually. | Stakeholders receive stale confidence. |

## 6. Commercial viability comparison

| Capability | Computer Mastery | Mature alternative | Decision |
|---|---|---|---|
| Classroom management, assignments, gradebook, SIS, mobile apps | Partial/specialist | Google Classroom already provides assignment workflows, analytics, grading, SIS links and Android/iOS access. | Integrate/export; do not reproduce. |
| Broad mastery content and dashboards | Narrow N5/N6/CAT, source-led | Khan Academy provides broad mastery levels, goals and teacher progress reporting. | Keep the local exam-specific intervention niche; do not compete on breadth. |
| Leak identifiers and lecturer-gated recovery | Strong and distinctive | General platforms emphasize assignments/mastery but not this exact exam-leak/release workflow. | Trademark the human intervention loop and terminology after legal review. |
| Local source packs and lecturer evidence | Strong potential | General tools require teachers to adapt content. | Make provenance, local exam alignment and lecturer scripts the commercial wedge. |

The product is viable as a specialist intervention and evidence layer for South African vocational/NSC computer studies. It is not cost-effective as a replacement for a full LMS. Feasibility depends on fixing content packaging, durable deployment storage, privacy/access controls and maintainability. Usability depends on reducing learner decisions and turning lecturer admin into an exception queue.

Sources: [Google Classroom product](https://edu.google.com/workspace-for-education/products/classroom/), [Google Classroom editions](https://edu.google.com/intl/en_in/workspace-for-education/products/classroom/editions/), [Khan Academy mastery progress](https://support.khanacademy.org/hc/en-us/articles/360031123551-How-can-I-monitor-mastery-progress-), [Khan Academy teacher reports](https://support.khanacademy.org/hc/en-us/articles/360031129891-What-reporting-options-are-available-on-Khan-Academy-for-teachers-to-track-student-performance).

## 7. Three-pass critic loop

| Pass | Argument for current project | Argument against | Weakness removed from plan |
|---|---|---|---|
| 1. Evidence | The core intervention logic and access boundaries are real; four targeted contracts/self-tests pass. | Passing marking does not prove source availability; both content contracts fail. | Baseline/content repair moved ahead of all UI work. |
| 2. Architecture | Rich pages accelerated delivery and preserve domain context. | Five route/domain files above 750 lines create high change cost and duplication. | Decomposition becomes its own gated bundle, not incidental cleanup. |
| 3. Product/user | Dense evidence supports lecturers and defensibility. | The same density burdens learners and repeats decisions that should be computed once. | One `nextAction`, progressive disclosure and role-separated information architecture become acceptance criteria. |

Compared with the last pass, N6 visibility, subject-aware navigation, telemetry and marking outputs improved. The previous unresolved items that remain material are durable storage, identity governance, content readiness visibility, mobile/accessibility proof and deeper N6 simulation. The newly confirmed regression is source-package incompleteness in this checkout.

## 8. Verification record

| Check | Result |
|---|---|
| Git state | `main` aligned with `origin/main`; clean before report generation. |
| Student access/navigation contract | Pass (4 route files). |
| Student isolation contract | Pass. |
| N5 marking/leak self-test | Pass (30 gates). |
| N6 marking/leak self-test | Pass (4 gates). |
| N5 content contract | Fail: missing temp/system references and missing Topic 5 source files. |
| N6 content contract | Fail: missing `theory_and_guides/Nated/Nated_6/Text_Book`. |
| Lint | Inconclusive: exceeded 60-second audit window. |
| Production build | Inconclusive: exceeded 180-second audit window. |

## 9. Recommended first increment

Start with Bundle 0 only. Repair manifest generation so it ignores temporary files, decide whether Topic 5/N6 source files belong in Git or an authenticated artifact store, make missing optional sources report `staged` rather than crash, and establish bounded lint/build CI. Re-run all gates. Only then authorize data or UI changes.
