# System Analysis And Design Workflow - Backward Mentor Proof

Date: 2026-05-19  
Scope: Computer Practice source-led learner gates, lecturer identity operations, audit controls, and student progression design.

## Purpose

This document completes the System Analysis and Design workflow by working backwards from the current implemented system to the earlier analysis and design decisions that made it possible. It is written for mentoring a student: each section explains what the section means, why it matters, what evidence in this repository proves it, and what a student should learn from it.

The current product is not only a set of pages. It is a controlled teaching system. Nated 5 and Nated 6 content is source-led, learner gates are tied to evidence, lecturers can release or hold progression, student identities are controlled through scoped codes, and audit tools explain whether content is ready enough to use. Working backwards shows the student that good systems are designed from outcomes, evidence, risks, users, and controls before screens are built.

## N5 To N6 Replication Proof

The N6 system-analysis document mirrors the N5 pattern by proving that the same controls exist across source evidence, learner gates, lecturer packs, CBT progression, automated marking, leak routing, generated artifacts, and content contracts. The N6 implementation is not a copied label change; it extends the N5 pattern into N6 Modules 2-5 with N6-specific source packs, learner gates, and lecturer evidence.

| N5 pattern already used | N6 replicated or extended pattern | Evidence |
| --- | --- | --- |
| N5 source-led learner gates are generated from classified source material. | N6 Modules 2-5 source-led gates are generated from classified N6 textbook and Sankofa pack material. | `scripts/generate-nated5-artifacts.py`, `scripts/generate-nated6-artifacts.py`, `docs/nated6-content-manifest.md` |
| N5 has a lecturer DOCX gate pack with table of contents, CBT framing, conceptual teaching, and marking cues. | N6 has a parallel lecturer DOCX gate pack for Modules 2-5 with the same required proof structure. | `docs/Nated_5_Lecturer_Gate_Pack.docx`, `docs/Nated_6_Lecturer_Gate_Pack.docx`, `scripts/source-led-docx-contract.py` |
| N5 learner gates use Guided recovery, Supported application, then Independent exam proof progression. | N6 learner gates keep the same Nated progression rule while adapting the work to N6 scenario, command, security, and evidence demands. | `src/data/nated5GateSnippets.json`, `src/data/nated6GateSnippets.json`, `src/lib/n6Intervention.ts` |
| N5 marking identifies leaks and routes recovery instead of returning only a score. | N6 marking returns readiness band, leak counts, recommended focus, misconception feedback, and next path. | `scripts/nated5-marking-and-leaks.mjs`, `scripts/nated6-marking-and-leaks.mjs` |
| N5 generated artifacts are checked by contracts before release. | N6 generated artifacts are checked by parallel N6 source, readiness, and DOCX contracts. | `scripts/nated5-content-contract.mjs`, `scripts/nated6-content-contract.mjs`, `scripts/source-led-readiness-contract.mjs` |

## Backward Workflow Map

| Backward step | Current implemented reality | Earlier analysis/design question | Mentoring explanation | Repository evidence |
| --- | --- | --- | --- | --- |
| 1. Operational product | Learners use N5/N6 gate flows and lecturers control release, identity, audits, uploads, and learning paths. | What final behaviour must the system prove? | Start with the running product because it exposes the real business rules. A system is complete only when users can act, errors are controlled, and evidence can be reviewed. | `src/app/admin/page.tsx`, `src/app/n6-gates/page.tsx`, `public/nated5/learner-gates.html` |
| 2. Evidence and audit layer | Source-led gates include primary sources, lecturer assessment cues, leak identifiers, evidence lists, and generated packs. | What proof shows that the learning material is legitimate and markable? | A design without evidence becomes opinion. The system therefore treats source files, manifests, hashes, readiness status, and generated artifacts as proof. | `docs/nated5-content-manifest.md`, `docs/nated6-content-manifest.md`, `scripts/source-led-readiness-contract.mjs` |
| 3. User roles and permissions | Student routes hide lecturer-only controls; lecturer routes expose release, profile codes, integrity review, and exports. | Who may see or change each item? | System analysis separates actors. A student should not see release controls or other learners' codes. A lecturer needs stronger controls because they carry assessment responsibility. | `src/app/api/intervention/students/route.ts`, `scripts/student-access-isolation-contract.mjs`, `scripts/student-access-navigation-contract.mjs` |
| 4. Learning progression | Student work progresses through Guided recovery, Supported application, then Independent exam proof for Nated paths; IED is reserved for NSC/CAT style paths. | How should weaker learners recover before moving forward? | The design does not push everyone to the same next page. It diagnoses readiness, routes leaks, and requires smaller recovery proof before stronger exam proof. | `scripts/generate-nated5-artifacts.py`, `src/data/nated5GateSnippets.json`, `src/data/nated6GateSnippets.json` |
| 5. Marking and leak diagnosis | Automated marking and leak scripts identify wrong-answer patterns and custom learning paths. | How will the system tell the lecturer why a learner failed? | A score alone is too blunt. Leak identifiers turn a result into an intervention decision: recall problem, instruction-control problem, timing problem, source-use problem, or evidence-quality problem. | `scripts/nated5-marking-and-leaks.mjs`, `scripts/nated6-content-contract.mjs` |
| 6. Content lifecycle | Generated artifacts are rebuilt from source-led definitions and checked by contracts. | How do we stop incomplete or duplicate material from becoming live? | The workflow uses contracts as a quality gate. If a source is not ready, it should stay staged or warning-only instead of silently becoming a learner gate. | `scripts/generate-nated5-artifacts.py`, `scripts/generate-nated6-artifacts.py`, `scripts/nated5-content-contract.mjs`, `scripts/nated6-content-contract.mjs` |
| 7. Interface design | Learner pages focus on student action; lecturer pages focus on control, review, and exports. | What should each user see first? | UI design follows the actor. A student needs the next task and feedback. A lecturer needs evidence, release state, identity, audit, and export actions. | `src/app/admin/page.tsx`, `src/components/Navbar.tsx`, `src/app/dashboard/page.tsx` |
| 8. Data and identity model | Student identity, allocated numbers, subject codes, profile codes, active state, and attempts are separated. | What data must remain stable, private, and auditable? | Good system design names the stable identity separately from temporary session state. This protects learner history and prevents one learner from reusing another learner's profile. | `src/lib/interventionStore.ts`, `src/app/api/intervention/admin/route.ts`, `src/app/api/intervention/profile/route.ts` |
| 9. Requirements analysis | The system must support source-led learning, lecturer-only governance, readiness decisions, CBT framing, and proof artifacts. | What non-negotiable requirements drove the build? | Requirements are not wishes. They are testable statements: the learner must be routed, the lecturer must be able to audit, and the source evidence must be visible to the system owner. | `docs/nated5-critic-loop.md`, `docs/nated6-content-manifest.md`, `scripts/source-led-docx-contract.py` |
| 10. Problem definition | The original problem is not "make a website"; it is "make a controlled teaching and assessment workflow with evidence, recovery, and lecturer trust." | What problem was the system solving before code existed? | The strongest analysis statement describes the pain clearly: learners need structured progression, lecturers need reliable evidence, and the system must prevent premature release or uncontrolled identity reuse. | Current repo structure: `src/app`, `src/lib`, `scripts`, `docs`, `public/nated5`, `public/nated6` |

## 1. Current Operational Product

### What this section means

The current operational product is the end point of the workflow. It is the place where learners, lecturers, scripts, documents, and controls meet. Working backwards from this point prevents vague analysis because every earlier design statement must explain something that exists or something that still needs to exist.

### Why it matters

Students often start system analysis by drawing screens. That is too early. A screen only matters if it supports a real operation. In this repo, the real operations are: release learning gates, complete CBT-style tasks, mark evidence, diagnose leaks, protect student identities, and give lecturers auditable control.

### Evidence in this repo

- `src/app/admin/page.tsx` holds lecturer operations such as readiness review, release sorting, identity controls, upload handling, audit downloads, and profile-code exports.
- `src/app/n6-gates/page.tsx` exposes the N6 learner gate path.
- `public/nated5/learner-gates.html` is the generated learner-facing Nated 5 gate artifact.
- `docs/Nated_5_Lecturer_Gate_Pack.docx` and `docs/Nated_6_Lecturer_Gate_Pack.docx` are lecturer-facing generated proof packs.

### Student mentoring explanation

Tell the student: "When you analyse a system, do not begin with buttons. Begin with what the organisation must be able to prove. Here the system must prove that a learner did the right work, that a lecturer can see the right evidence, and that progression is not released blindly."

## 2. Evidence And Audit Layer

### What this section means

The evidence layer answers: "Why should we trust this learning gate?" It connects a learner task to source material, a lecturer assessment cue, a leak identifier, evidence requirements, and readiness status.

### Why it matters

Without an evidence layer, a learning app can become a collection of disconnected activities. The lecturer cannot tell whether a task came from the syllabus, whether the proof is enough, or whether a weak answer points to a real learning gap. Evidence also helps prevent duplication because a generated gate must point back to its source and artifact linkage.

### Evidence in this repo

- `docs/nated5-content-manifest.md` states that Topic 1 and Topic 2 are backed by Nated 5 textbook folders, Topic 4 is backed by supplied evidence files, and Topic 5 is source-led with readiness handling.
- `docs/nated6-content-manifest.md` states that Nated 6 treats the syllabus as the minimum boundary and adds scenario reasoning, leak routing, and lecturer evidence.
- `scripts/source-led-readiness-contract.mjs` checks readiness metadata and generated artifact linkage.
- `scripts/source-led-docx-contract.py` checks lecturer DOCX packs for required sections and gate tokens.

### Student mentoring explanation

Tell the student: "Evidence is the bridge between a system feature and a trustworthy decision. If a lecturer releases a student, there must be a reason. If a gate exists, there must be a source. If a learner fails, there must be a diagnosis."

## 3. User Roles And Permissions

### What this section means

User-role analysis defines who may do what. In this system the main actors are students and lecturers. Students complete work and view their own progress. Lecturers manage release, identity, evidence uploads, audit exports, and intervention decisions.

### Why it matters

Role confusion is a system design defect. If students can see lecturer-only controls, the assessment workflow loses integrity. If lecturers cannot see enough detail, they cannot mentor or intervene. The design must therefore separate student-facing learning from lecturer-facing governance.

### Evidence in this repo

- `src/app/api/intervention/students/route.ts` requires lecturer access for override behaviour and controls device override behaviour.
- `src/app/admin/page.tsx` presents the workspace as lecturer-only and includes roster, audit, release, upload, and support operations.
- `scripts/student-access-navigation-contract.mjs` checks lecturer-only profile-code visibility, printable handouts, downloadable exports, and student route separation.
- `scripts/student-access-isolation-contract.mjs` checks learner identity isolation and access-code handling.

### Student mentoring explanation

Tell the student: "A role is not a label. A role is a set of permissions and responsibilities. A lecturer is allowed to make governance decisions. A student is allowed to learn and submit evidence. Mixing those two creates security and assessment problems."

## 4. Learning Progression Design

### What this section means

Progression design explains how a learner moves from weaker performance to stronger performance. For this repo's Nated student paths, the progression is Guided recovery, then Supported application, then Independent exam proof. IED is not used for Nated paths here; it is reserved for NSC/CAT style applications.

### Why it matters

A learning system should not simply mark a learner wrong and move on. It should use the result to choose the next correct recovery step. Guided recovery isolates a basic weakness. Supported application strengthens the same area with more structured practice. Independent exam proof asks the learner to prove readiness in a more independent, exam-like way.

### Evidence in this repo

- `scripts/generate-nated5-artifacts.py` builds Nated 5 gates with progression text such as Guided recovery, Supported application, and Independent exam proof.
- `src/data/nated5GateSnippets.json` and `src/data/nated6GateSnippets.json` preserve gate snippets, evidence requirements, lecturer assessment cues, and progressions.
- `docs/nated5-critic-loop.md` states that implemented gates have primary source, learner task, lecturer assessment cue, leak identifier, evidence list, and CBT progression.

### Student mentoring explanation

Tell the student: "Progression is a design decision. It decides what happens after a weak attempt. A good system does not punish the student with random repetition; it sends the student to the smallest useful correction path."

## 5. CBT And Psychological Framework

### What this section means

CBT framing means the learning flow uses small, structured, behaviour-based tasks rather than vague advice. The system asks the learner to identify, attempt, receive feedback, correct a leak, and prove readiness. The psychological design includes cognitive load control, retrieval practice, error-based learning, metacognition, and confidence rebuilding.

### Why it matters

Many learners fail because they do not know how to recover from mistakes. CBT-style design helps because it turns a mistake into a visible pattern and then into a next action. It also keeps tasks small enough for anxious or weak learners to attempt without being overwhelmed.

### Evidence in this repo

- Generated gate scripts include CBT progression and evidence requirements.
- Marking scripts identify leaks rather than only producing scores.
- Lecturer packs explain how to assess evidence and route recovery.

### Student mentoring explanation

Tell the student: "The psychology is not decoration. It is part of the system requirement. If a learner is weak, the system must lower confusion, show the mistake pattern, and ask for one clear recovery proof."

## 6. Marking, Leak Identifier, And Custom Learning Paths

### What this section means

Marking checks whether the learner met the task. Leak identifiers explain what kind of weakness caused the failure. Custom learning paths then prescribe what the learner should do next.

### Why it matters

A mark of 40 percent tells the lecturer that a learner is weak. A leak identifier tells the lecturer why. That difference matters because the same score can have different causes: poor recall, weak instruction reading, poor time discipline, shallow scenario reasoning, or missing evidence.

### Evidence in this repo

- `scripts/nated5-marking-and-leaks.mjs` defines Nated 5 leak-driven marking expectations.
- `scripts/nated5-content-contract.mjs` and `scripts/nated6-content-contract.mjs` check that gates expose lecturer-markable evidence and required gate fields.
- `src/app/admin/page.tsx` surfaces readiness bands, leak totals, selected attempts, and support assignment flows.

### Student mentoring explanation

Tell the student: "A good automated marker is not only a judge. It is a diagnostic assistant. It helps the lecturer choose the next teaching move."

## 7. Content Lifecycle And Generator Design

### What this section means

The content lifecycle describes how material moves from source files to generated learner and lecturer artifacts. Generator design means the system uses scripts to produce consistent HTML, DOCX, manifests, snippets, and contracts instead of manually maintaining disconnected copies.

### Why it matters

Manual copies drift. A generated artifact can be rebuilt and checked. This is why the repo has Nated 5 and Nated 6 generator scripts, content contracts, DOCX contracts, readiness contracts, and generated manifest files.

### Evidence in this repo

- `scripts/generate-nated5-artifacts.py` writes Nated 5 learner HTML, lecturer DOCX, manifests, critic-loop notes, and exam material.
- `scripts/generate-nated6-artifacts.py` writes the parallel Nated 6 artifacts.
- `package.json` includes generator and test commands for generated artifacts.
- `public/nated5` and `public/nated6` contain generated learner/public proof outputs.

### Student mentoring explanation

Tell the student: "A generator is a design control. It keeps the system consistent. If the source changes, the generated documents can be rebuilt. If a contract fails, the team knows the content is not ready."

## 8. Interface And Navigation Design

### What this section means

Interface design decides what each actor sees, in what order, and with what controls. Navigation design decides how users move through the system without crossing into the wrong role or losing their session.

### Why it matters

A student interface should not feel like an admin tool. A lecturer interface should not hide the evidence needed for decisions. The system therefore separates learner action from lecturer governance.

### Evidence in this repo

- `src/components/Navbar.tsx` consolidates lecturer navigation and controls lecturer logout behaviour.
- `src/app/dashboard/page.tsx` communicates learner readiness and next action.
- `src/app/admin/page.tsx` groups lecturer operations into review, release, identity, support, upload, and audit workflows.

### Student mentoring explanation

Tell the student: "A screen is a role-based decision surface. If the screen shows too much, the user gets confused. If it shows too little, the user cannot complete the job."

## 9. Data And Identity Design

### What this section means

Data design defines the stable records that the system must protect. In this repo that includes student codes, subject codes, allocated numbers, profile codes, active state, attempts, evidence uploads, release records, and audit records.

### Why it matters

Identity mistakes are high-risk. If one learner can reuse another learner's profile, the assessment record becomes unreliable. If lecturer override is not audited, support actions cannot be trusted later.

### Evidence in this repo

- `src/lib/interventionStore.ts` manages intervention, student identity, attempts, release, and support data structures.
- `src/app/api/intervention/profile/route.ts` enforces profile scope.
- `src/app/api/intervention/admin/route.ts` supports lecturer-side identity and administration operations.
- `src/app/api/intervention/students/route.ts` handles claim and override boundaries.

### Student mentoring explanation

Tell the student: "Data design is not only tables. It is trust. The system must know who the learner is, which subject they belong to, what they attempted, and who changed their access."

## 10. Requirements Analysis

### What this section means

Requirements analysis turns the problem into testable statements. In this repo the requirements are not abstract: the system must generate source-led artifacts, preserve lecturer-only controls, mark learner gates, identify leaks, protect identity, and produce auditable proof.

### Why it matters

Weak requirements produce weak systems. Strong requirements can be tested. For example, "the lecturer must be able to download a roster handout" is testable. "The system should be helpful" is not testable until it is translated into visible actions.

### Evidence in this repo

- `scripts/student-access-navigation-contract.mjs` checks navigation, lecturer-only roster actions, and student/lecturer separation.
- `scripts/source-led-readiness-contract.mjs` checks source-led readiness.
- `scripts/source-led-docx-contract.py` checks generated lecturer DOCX proof packs.
- `scripts/topic-lifecycle-contract.mjs` checks topic lifecycle artifacts.

### Student mentoring explanation

Tell the student: "A requirement should be clear enough that a script, lecturer, or tester can say pass or fail."

## 11. Problem Definition

### What this section means

Problem definition is the first analysis step, even though it appears last in this backward document. It states the real pain the system solves before implementation begins.

### Final problem statement

The system must help Computer Practice learners move from weak or uncertain performance to exam-ready performance through structured CBT-style gates, source-led evidence, automated marking, leak diagnosis, and lecturer-controlled release. It must protect learner identity, keep lecturer-only controls out of student routes, and provide enough audit proof for a lecturer to explain every progression decision.

### Why it matters

This problem statement is stronger than "build an education app" because it includes the users, the learning need, the risk, the evidence requirement, and the control requirement.

### Student mentoring explanation

Tell the student: "The problem statement is the anchor. If a feature does not help solve this problem, it should be questioned. If a missing feature prevents this problem from being solved, it should be prioritised."

## Lecturer Mentoring Script

Use this script when explaining the workflow to a beginner student:

> We are going to read the system backwards. We start with what exists now: learners complete N5 and N6 gates, lecturers control release and identity, and the system produces evidence. Now we ask why each part exists. The learner gates exist because learners need structured practice. The lecturer controls exist because assessment decisions must be trusted. The manifests exist because learning content must point back to source files. The leak identifiers exist because a wrong answer must lead to a useful recovery path. The identity rules exist because student records must belong to the correct student. When we work backwards like this, we discover the analysis and design decisions hidden inside the working system.

Follow-up explanation:

> In System Analysis and Design, never treat a screen as the whole system. A screen is only one expression of requirements, users, data, process, security, and evidence. If you can explain those parts, you understand the system. If you can only describe the screen, you are still at the surface.

## 3-Pass Review And Comparison

| Review pass | Strength of that pass | Weakness or gap found | Comparison to prior pass | Final correction made |
| --- | --- | --- | --- | --- |
| Pass 1: Current-state inventory | Identified implemented N5/N6 gates, lecturer admin operations, generated artifacts, and contracts. | Risked becoming only a feature list. It did not yet teach the student how analysis decisions connect to implementation. | Baseline pass. It proved the system exists but did not yet explain why each part matters. | Added "what this means", "why it matters", repository evidence, and student mentoring explanation under each major section. |
| Pass 2: Backward design mapping | Connected implemented features back to earlier design questions: roles, data, progression, evidence, lifecycle, and requirements. | Still needed stronger critique and clearer distinction between Nated progression and NSC/CAT IED progression. | Improved over Pass 1 by showing cause-and-effect, but still had risk of overgeneralising progression rules. | Explicitly stated Nated progression as Guided recovery -> Supported application -> Independent exam proof and reserved IED for NSC/CAT paths only. |
| Pass 3: Release-ready mentor artifact | Produced a coherent teaching document with evidence, lecturer script, proof table, and review trail. | Remaining weakness: this document proves workflow understanding but does not replace live source-led contracts or full browser testing. | Stronger than Pass 2 because it is usable for mentoring and includes self-critique. | Kept scope to docs/artifacts, avoided touching existing generator/manifests/admin API files, and added standalone HTML/DOCX proof artifacts. |

## Accuracy And Risk Statement

Estimated accuracy: 90% or higher for the current repo-backed workflow explanation, based on repository evidence from docs, scripts, generated artifacts, and admin/student source files available in the current worktree.

Residual risks:

- The worktree already contains many uncommitted source-led and admin changes by others, so this artifact deliberately avoids claiming those changes are release-complete.
- This document explains the workflow and evidence model; it does not certify that every modified source-led file in the dirty worktree passes all full release checks.
- DOCX visual layout should be reviewed in Word or LibreOffice after generation if exact pagination is important.

## Mentor Checklist

Use this checklist to test whether a student understands the workflow:

- Can the student explain the difference between a learner gate and a lecturer control?
- Can the student point to a source manifest and explain why it matters?
- Can the student explain why Guided recovery comes before Supported application and why Independent exam proof is stronger proof?
- Can the student explain why IED is reserved for NSC/CAT paths and not used in this Nated workflow?
- Can the student explain why a score is weaker than a score plus leak identifier?
- Can the student explain why identity isolation is part of system design, not only security?
- Can the student work backwards from an admin release decision to requirements, data, process, and evidence?
