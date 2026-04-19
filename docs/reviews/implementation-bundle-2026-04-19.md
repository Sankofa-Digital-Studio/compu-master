# Implementation Bundle Plan

Date: 2026-04-19
System: Computer Master Class

## Goal

Finish the application in deliberate bundles that are large enough to move the product forward, but narrow enough to avoid endless re-analysis and context drift.

## Recommended Execution Order

1. Identity, roles, and data foundation
2. Student access and session lock flow
3. Dashboard and home experience
4. Gate delivery and assessment runtime
5. Recovery and adaptive learning loop
6. Lecturer workspace and release control
7. Content operations and ingestion authority
8. Verification, deployment, and analytics

## Bundle 1. Identity, Roles, and Data Foundation

### Objective

Replace fragile file-backed identity and attempt handling with a proper backend and enforce role separation between students and lecturers.

### Tasks

- move student, release, attempt, and profile data into a durable backend
- add lecturer authentication and role checks
- keep student sessions locked to one chosen learner on the device
- remove remaining assumptions that student access is trusted by default

### Prompt

Implement Bundle 1 for the Computer Master Class app. Replace file-backed student, release, attempt, and profile persistence with a durable backend. Add lecturer authentication and role enforcement for admin and roster actions. Preserve the current seeded students and the current student lock flow, but remove any remaining student-side assumptions of trust. Work end-to-end: schema, API routes, session handling, migration logic, and UI adjustments where needed. Run in no-autopilot mode, do a critic loop at the end, and report remaining risks.

## Bundle 2. Student Access and Session Lock Flow

### Objective

Make student entry feel like a clean roster access surface rather than a technical setup page.

### Tasks

- simplify roster picking further
- tighten subject routing so students only see the correct stream
- improve access-number verification on secondary devices
- add better empty-state and failure-state messaging

### Prompt

Implement Bundle 2 for the Computer Master Class app. Refine the student access flow so it behaves like a clean roster picker for learners, not an admin form. Keep subject scope strict, improve verification for secondary devices, and make the empty, error, and fallback states clearer. Do not reintroduce manual student creation on the student side. Review the mobile flow critically and report any remaining confusion points.

## Bundle 3. Dashboard and Home Experience

### Objective

Turn the first screen into a high-clarity action surface with minimal friction.

### Tasks

- reduce remaining explanatory density
- strengthen readiness, top leaks, and next action surfaces
- improve desktop density without losing the mobile gains
- tighten copy across home and dashboard

### Prompt

Implement Bundle 3 for the Computer Master Class app. Refine the home page and dashboard so the first visible area is always action-first: readiness, top leaks, next move, and progress. Reduce explanatory clutter, especially on desktop, without losing the mobile-first structure already added. Keep the visual language consistent with the current product. End with a multiperspective review that compares the updated flow against the last pass.

## Bundle 4. Gate Delivery and Assessment Runtime

### Objective

Make the assessment experience robust, controlled, and clear under exam pressure.

### Tasks

- harden timer and submission behavior
- improve in-progress mobile navigation and question-state clarity
- ensure gate status and saved attempt restoration are reliable
- review submitted-result hierarchy again after backend changes

### Prompt

Implement Bundle 4 for the Computer Master Class app. Focus on the active gate runtime: timer integrity, saved-attempt restoration, submission safety, mobile question navigation, and clear result states after submission. Preserve the current leak scoring and rubric logic unless a bug requires a change. Treat this as an exam-pressure flow, not a generic quiz page. Finish with verification notes and remaining failure modes.

## Bundle 5. Recovery and Adaptive Learning Loop

### Objective

Turn recovery into a strong corrective engine rather than a side page with drills.

### Tasks

- deepen memo logic for recovery scoring
- improve progression from one drill to the next
- connect recovery outcomes back into readiness and dashboard messaging
- consider lecturer override or assignment logic for recovery packs

### Prompt

Implement Bundle 5 for the Computer Master Class app. Strengthen the recovery and adaptive learning loop so the page behaves like a true corrective engine. Improve memo scoring, progression logic, and the connection between recovery outcomes and the dashboard state. Keep the student page lean and move any lecturer-grade evidence or justification to separate support surfaces where needed. End with a critic-loop review focused on student cognitive load.

## Bundle 6. Lecturer Workspace and Release Control

### Objective

Build the teacher-facing side into a real operational console instead of a thin control view.

### Tasks

- improve lecturer release management
- make roster, attempt, leak, and intervention review easier
- add clearer teacher workflows for assigning support materials
- keep lecturer content clearly separate from student content

### Prompt

Implement Bundle 6 for the Computer Master Class app. Build out the lecturer workspace so it supports release control, roster review, attempt inspection, leak analysis, and support assignment as a real operational console. Keep the student and lecturer mental models separate. Prioritize clear review workflows over visual decoration. Finish with a backend and UX critique.

## Bundle 7. Content Operations and Ingestion Authority

### Objective

Reduce manual content fragility and make the archive-backed system more authoritative.

### Tasks

- formalize content ingestion workflows
- improve traceability between source material, gate content, and remediation
- add lecturer-side visibility into source quality and content coverage
- reduce manual duplication inside the app layer

### Prompt

Implement Bundle 7 for the Computer Master Class app. Improve the content operations layer so source files, extracted evidence, gate content, and remediation mappings are easier to manage and less manually fragile. Do not treat this as only a data task; the lecturer side must be able to see what is mapped, what is missing, and what is weak. End with a review of content authority risks.

## Bundle 8. Verification, Deployment, and Analytics

### Objective

Finish the application with a repeatable release process and product-level visibility.

### Tasks

- fix any remaining build or deployment blockers
- add analytics or event tracking for key student actions
- add browser-based verification flows
- align branch and deployment workflow with stable production release

### Prompt

Implement Bundle 8 for the Computer Master Class app. Focus on verification, deployment, and analytics. Add or improve event tracking for key student actions, make the release path more reliable, and create a repeatable browser-based verification flow for the major student journeys. Treat this as product hardening, not feature expansion. End with a release-readiness report.

## Model Use Guidance

### Best use of `gpt-5.3-codex`

Use it for:

- one bundle at a time
- bounded implementation prompts
- refactors where the scope is already decided
- repeated patch work and follow-up fixes

Do not use it as the only model for:

- product strategy across many bundles at once
- deep critic-loop evaluation across architecture, UX, and pedagogy
- ambiguous tasks where the scope is still being decided

### Recommended operating pattern

1. Use a stronger reasoning pass to define the bundle boundary and acceptance criteria.
2. Use `gpt-5.3-codex` to implement one bundle tightly.
3. Run a critic-loop review after that bundle.
4. Only then move to the next bundle.

This is the best way to reduce credit waste and stop circling around the block.
