# UAT Execution Plan: Landing, Student Access, Dashboard

## DRAFT

Scope is limited to the landing page, student access, and dashboard. No production merge or production deployment is allowed in this pass. The preview environment is the review target.

The readiness map is not a gate. It is the learner-routing directive that should drive intervention depth. A learner around 70% should be moved toward lighter confirmation and mastery work, while a learner around 20% should receive deeper recovery, guided repetition, and smaller proof tasks. The interface must make this obvious without blocking entry.

Primary work:

| Area | Improvement | Intended Impact |
|---|---|---|
| Landing loader | Hold the first loader for about 3 seconds | Prevent the fast flash from feeling like an error |
| Intervention notice | Remove stale intervention framing from the main student landing emphasis | Avoid outdated urgency cards until second semester schedule is supplied |
| Readiness map | Promote it visually and explain that it directs individual intervention | Make students understand they must answer honestly because it changes their route |
| Readiness taxonomy | Replace generic Paper 1 / Paper 2 / Internal labels with stream-aware structures | CAT, Nated, and future CompTIA should not share inaccurate labels |
| CTA cleanup | Remove duplicate student access CTAs | Reduce confusion |
| Online register | Add a lightweight entry point only | Prepare the feature without overbuilding the data model in this pass |
| Student access | Group learner profiles by surname/name ranges in accordions | Reduce scroll fatigue |
| Student access actions | Hide continue until a profile exists, hide lecturer override until lecturer access exists | Reduce competing actions and accidental use |
| Student-facing copy | Replace lecturer-facing or harsh wording | Improve student engagement |
| N5 gates/resources | Keep lecturer DOCX, manifest, critic loop, classified files out of student view | Separate student learning from lecturer control artifacts |
| Dashboard | Keep marks, insights, academic board, gate release sequence, risk tag, and recovery entry | Preserve useful current dashboard sections |
| First-use info | Allow students to hide completed/extra-reading guidance per device | Reduce repeated clutter |
| Back to top | Add to long student pages | Improve laptop/mobile navigation |

## REVIEW

Constraints:

| Constraint | Decision |
|---|---|
| Production | Do not deploy or merge to production |
| Testing | Use focused local checks and preview deployment; preview UAT remains separate |
| Readiness map | Strong directive, not a hard gate |
| Register | Entry point only unless a later pass supplies attendance requirements |
| File placement | Student views get learner assets; lecturer artifacts move to lecturer/admin surfaces |
| Wording | Remove visible use of "weak" where it describes learners or their work |

Risks:

| Risk | Control |
|---|---|
| Readiness map becomes decorative instead of directive | Add clear copy and route-style cards showing what each selection changes |
| Student access grouping hides learners | Keep search-free alphabetical accordions openable with visible counts |
| Lecturer assets disappear from all access | Hide from student route only; keep admin/lecturer path available |
| Too much dashboard cleanup in one pass | Keep this pass to visible copy, first-use clutter, and student/lecturer separation |

## PUBLISH

Implementation sequence:

1. Update landing page loader, readiness map priority, stream labels, CTA duplication, and online register entry point.
2. Update student access profile grouping and action visibility.
3. Update N5 gate/resource student surfaces and dashboard student-facing wording/clutter.
4. Run focused checks for student access, Nated content, lint on touched files, and a Next build if practical.
5. Commit, push `dev`, and deploy a new Vercel preview only.

Success criteria:

| Check | Expected Result |
|---|---|
| Landing page | Readiness map appears as a directive for individualized intervention |
| Student access | Learner profiles are grouped and actions are not shown prematurely |
| Dashboard | Kept high-value sections remain accessible without repeated intro clutter |
| Lecturer-only artifacts | Not shown as student learning cards |
| Deployment | New preview URL produced from pushed `dev` |
