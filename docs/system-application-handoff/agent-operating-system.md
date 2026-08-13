# Education Intervention Agent Operating System

Version: 2026-05-21

This document defines how to build new education intervention systems from the proven `computer-master-class` structure. It is written for two operators:

- ChatGPT, which should create low-cost draft artifacts before Codex spends implementation tokens.
- Codex, which should inspect the repo, integrate artifacts, wire scripts and application surfaces, verify, and deploy when requested.

The target learning streams are:

1. Entrepreneurship and Business Management N6
2. Financial Accounting N4
3. NSC Mathematics Grade 12, including IEB where required

IEB means Independent Examination Board. IEB handling applies only to NSC Mathematics Grade 12 unless the user explicitly expands it.

## 1. Operating Principle

Do not start new systems from a blank repo. Do not blindly clone every computer-practice-specific detail from this app. The best path is to extract a clean education intervention template from the proven architecture, then create one subject pack at a time.

The repeatable build order is:

1. Confirm current repo state and source folders.
2. Ask ChatGPT for low-cost draft artifacts when the task is content-heavy.
3. Review source alignment before application integration.
4. Generate learner, lecturer, manifest, marking, and critic-loop artifacts.
5. Wire the artifacts into live catalogs, routes, admin controls, and recovery logic.
6. Run focused contract tests first.
7. Run lint, typecheck, and build before release.
8. Deploy only after local verification and only claim deploy success when the Vercel URL is confirmed.

## 2. Architecture To Preserve

Every new subject system must preserve these proven parts:

| Layer | Required Pattern | Reason |
| --- | --- | --- |
| Student access | Locked learner identity, subject scope, and session boundary | Prevents learners from seeing or reusing another learner profile |
| Lecturer/admin | Lecturer-only release controls, roster, audit, and uploads | Keeps progression controlled by teaching evidence |
| Progression | Gate-based flow with readiness bands | Students progress after evidence and recovery, not by browsing content |
| Source manifest | Every artifact maps back to source files or declared assumptions | Keeps generated content auditable |
| Readiness checks | Contract scripts for source, DOCX, marking, and release state | Catches incomplete bundles before deployment |
| CBT framing | Cognitive and behavioural support built into every learner path | Reduces panic, avoidance, weak self-monitoring, and random revision |
| Leak identifiers | Mark-loss patterns tagged by code | Turns marks into targeted recovery actions |
| Recovery paths | Custom next steps based on top leaks | Makes remediation precise instead of generic |
| Examiner thinking | Explicit training in mark-worthy answer construction | Students learn how marks are awarded, not only the topic content |
| Deployment | Vercel preview and production workflow | Keeps release review concrete and reproducible |
| Persistence | Supabase-ready production layer with local SQLite/dev fallback | Gives new projects scalable persistence without blocking local work |

## 3. Mandatory Agent Notification Protocol

Before using ChatGPT, Codex sub-agents, worker agents, reviewer agents, document agents, or any other agent, notify the user first.

The notification must include:

| Field | Required Content |
| --- | --- |
| Who to use | ChatGPT, Codex, worker agent, reviewer agent, document agent, or another named tool |
| Why needed | Artifact drafting, code integration, visual QA, DOCX generation, marking logic, deployment, review, or another concrete reason |
| Context to provide | Subject, source files, repo paths, current branch or commit, target outputs, constraints, and acceptance criteria |
| Expected return | File list, summary, verification evidence, unresolved risks, and next action |
| Reasoning level | Low, medium, high, or xhigh, with reason |
| Credit-saving purpose | How this avoids unnecessary Codex implementation tokens or repeated work |

Use this exact handoff block when delegating:

```md
Agent required: <ChatGPT | Codex | worker agent | reviewer agent | document agent>
Reason: <why the agent is needed>
Context to provide:
- Subject:
- Source files or repo paths:
- Target outputs:
- Constraints:
- Acceptance criteria:
Expected return:
- Files created or changed:
- Summary:
- Verification evidence:
- Risks or missing inputs:
Reasoning level: <low | medium | high | xhigh> because <reason>
Credit-saving purpose: <how this reduces Codex cost or avoids rework>
```

Default use:

- ChatGPT first for learner drafts, lecturer scripts, rubrics, examiner-thinking examples, CBT framing, HTML/DOCX/MD drafts, and source-alignment tables.
- Codex second for repo inspection, integration, application wiring, script creation, focused verification, release checks, and deployment.

## 4. Reasoning Level Guide

| Work Type | Recommended Operator | Reasoning Level | Why |
| --- | --- | --- | --- |
| Bulk learner notes and first-pass examples | ChatGPT | Medium | Saves Codex tokens while producing editable drafts |
| Curriculum alignment and examiner-thinking design | ChatGPT | High | Requires judgment about syllabus, marks, and misconceptions |
| Lecturer teaching script and conceptual explanations | ChatGPT | High | Needs clarity for students with weak prior knowledge |
| Repo inspection and small integrations | Codex | Medium | Needs precise file edits and verification |
| Student identity, access, session, or data boundary changes | Codex | High or xhigh | High-risk security and privacy surface |
| Cross-subject architecture, persistence, or release blockers | Codex | High or xhigh | Affects future projects and deployment reliability |
| Formatting-only fixes | ChatGPT or Codex | Low | Low risk if content is already approved |

## 5. Required Subject Pack Structure

Each subject pack must include:

| Artifact | File Type | Purpose |
| --- | --- | --- |
| Learner hub | HTML | Mobile-responsive student path for Android and iPhone |
| Lecturer guide | DOCX | Professional guide with script, explanations, tables, and teaching sequence |
| Manifest and audit | MD | Source alignment, artifact list, readiness state, assumptions, and risks |
| Critic-loop audit | MD | Three-pass review with weaknesses found and fixed |
| Marking and leak script | MJS | Automated marking, leak counts, readiness band, and custom recovery |
| Integration checklist | MD | Steps for Codex to wire the pack into the application |

Every student-facing stream must include progression through:

1. ELIM 15
2. ELIM 18
3. Level 4
4. Level 5

NSC Mathematics Grade 12 may include IEB-specific branches. N6 and N4 streams must not include IEB-specific logic unless the user explicitly asks for it.

## 6. Examiner Thinking And Mark-Worthy Answers

Every subject must include a module named:

**Examiner Thinking and Mark-Worthy Answers**

The module must teach:

- how marks are allocated
- command words and required response types
- what weak answers look like
- what mark-worthy answers look like
- how to convert rough knowledge into examiner language
- memo and rubric interpretation
- common traps that cause mark loss
- worked before and after answer examples
- lecturer explanation of why the improved answer earns marks

The marking and leak scripts must detect learners who know content but lose marks through:

- poor answer framing
- weak method communication
- missing justification
- poor layout
- incomplete examiner language
- calculation or working-note gaps
- command-word mismatch
- unsupported claims

## 7. Subject Defaults

### Entrepreneurship and Business Management N6

Default emphasis:

- case studies
- business decision quality
- consequence language
- command-word interpretation
- mark-worthy business justification
- simple conceptual explanation before technical terminology

Typical leaks:

- `COMMAND_WORD_MISMATCH`
- `THIN_JUSTIFICATION`
- `NO_BUSINESS_CONSEQUENCE`
- `UNSUPPORTED_CLAIM`
- `CASE_STUDY_MISREAD`

ChatGPT handoff context:

- Ask for case-study learning packs, lecturer scripts, weak vs strong answer examples, and rubric tables.
- Use high reasoning for examiner-thinking and case-study judgement.
- Require source-alignment notes and assumptions.

### Financial Accounting N4

Default emphasis:

- layouts
- ledgers
- working notes
- process accuracy
- calculation trails
- format marks
- step-by-step marking

Typical leaks:

- `LAYOUT_DISCIPLINE`
- `WORKING_NOTE_GAP`
- `LEDGER_PROCESS`
- `CALCULATION_ACCURACY`
- `FORMAT_MARK_LOSS`

ChatGPT handoff context:

- Ask for worked examples, ledger layouts, common error patterns, marking rubrics, and recovery drills.
- Use high reasoning for accounting process chains and medium reasoning for formatting drafts.
- Require every calculation answer to show how marks are earned.

### NSC Mathematics Grade 12

Default emphasis:

- CAPS-aware progression
- IEB-aware branch where required
- method marks
- accuracy marks
- communication marks
- misconception diagnosis
- mark-worthy mathematical reasoning

Typical leaks:

- `METHOD_MARK_LOSS`
- `ALGEBRAIC_REASONING`
- `DIAGRAM_INTERPRETATION`
- `CALCULATOR_DEPENDENCE`
- `IEB_WORDING_MISMATCH`

ChatGPT handoff context:

- Ask for misconception maps, worked solutions, mark-allocation tables, CAPS/IEB comparison notes, and examiner-thinking examples.
- Use high reasoning for syllabus and exam-board mapping.
- Require clear separation between CAPS general rules and IEB-specific wording.

## 8. CBT And Psychological Guardrails

Every learner artifact must include CBT-informed support without becoming therapy or clinical advice.

Required patterns:

- Break work into visible next actions.
- Name the leak before giving more content.
- Use evidence-based correction: show, check, retry.
- Reduce avoidance by giving short recovery tasks.
- Separate identity from performance: the mark identifies a leak, not learner worth.
- Use readiness bands to decide the next action.
- Require reflection only when it improves the next attempt.

Avoid:

- shame language
- vague motivation
- long unfocused revision lists
- giving answers without method checking
- progressing students without evidence
- hiding the marking reason from the learner

## 9. Three-Pass Analysis Standard

Every important artifact must pass three reviews:

| Pass | Question | Output |
| --- | --- | --- |
| Pass 1: Structure | Does the artifact include all required parts? | Missing sections list |
| Pass 2: Teaching and marking | Can a weak learner understand it, and can a lecturer mark it? | Weaknesses and fixes |
| Pass 3: Integration and risk | Can Codex wire and verify it without guessing? | Final risks, assumptions, and acceptance checks |

The critic-loop file must compare each pass to the last pass and state what weakness was removed.

## 10. Environment Lessons

Known lessons from this application:

- Windows PowerShell can be slower or awkward for some npm/npx tasks; `cmd /c` is often a reliable fallback.
- Vercel deploys may pass local build but fail on certificate validation. Use `NODE_OPTIONS=--use-system-ca` when the Windows certificate chain causes `unable to verify the first certificate`.
- Do not claim a deploy until the preview or production URL is confirmed.
- Cypress can fail because of Windows cache or executable permission issues. Repair or verify the Cypress cache before assuming application failure.
- Build verification catches bad JSX, invalid leak codes, route regressions, and Next.js type issues.
- Large source folders can make broad recursive searches slow. Use targeted `rg` searches and inspect known control files first.
- Keep generated artifacts, manifest files, and contract logic in sync. Do not update only one surface.

## 11. Quality Assurance Path

Start with focused checks, then broaden.

For this repo:

```bash
node scripts/agent-uptime-check.mjs --help
node scripts/create-subject-project.mjs --help
npm run lint
npx tsc --noEmit
npm run build
```

For source-led subject packs:

```bash
npm run test:source-led-docx
npm run test:source-led-readiness
node scripts/<subject>-marking-and-leaks.mjs --self-test
```

For student access or identity changes:

```bash
npm run test:student-access-navigation
npm run test:student-access-isolation
npm run test:student-identity-lifecycle
```

For deployment:

```bash
npm run build
npm run deploy:preview
npm run deploy:prod
```

Use production deploy only when explicitly requested.

## 12. Mistakes To Avoid

| Mistake | Impact | Correct Path |
| --- | --- | --- |
| Starting from a blank repo | Rebuilds solved problems and wastes implementation time | Extract a template from proven app patterns |
| Copying all N5/N6/CAT assumptions | Pollutes new subjects with wrong language | Keep shared engine separate from subject content |
| Making only reference pages | Students cannot use the content in the live flow | Wire gates into catalogs, routes, admin, marking, and recovery |
| Skipping source manifest | Generated artifacts become unauditable | Require source alignment and assumptions |
| Leaving out lecturer scripts | Teachers cannot explain the "why" | Every subject gets a lecturer guide |
| Marking only percentages | Students do not know what to fix | Return leak counts and recovery paths |
| Deploying without proof | Release claims become unreliable | Verify locally and confirm hosted URL |
| Using an agent silently | User loses control of context and cost | Notify user with the required handoff block first |

## 13. Commercial Viability Guardrail

For commercial applications, compare existing sources, tools, and websites before building. Do not reproduce a working product with no distinctive value. The trademark advantage of this system should be its intervention intelligence:

- source-led learning
- lecturer-controlled release
- leak-based marking
- recovery paths
- examiner-thinking modules
- auditable progression
- learner-specific support

The product should have a clear instructional heartbeat: every mark must lead to an explanation, every explanation must lead to a recovery action, and every recovery action must prepare the next assessment.

## 14. New Project Recommendation

The recommended start for a new project is:

1. Create a template-derived education intervention project.
2. Add shared services: Vercel, Supabase-ready persistence, local dev fallback, health checks, release scripts, and artifact scaffolding.
3. Add the first subject pack only after its source alignment is clear.
4. Use ChatGPT for draft artifacts and Codex for integration.
5. Verify the full student to lecturer to marking to recovery loop.
6. Deploy preview.
7. Promote production only when requested and verified.

This keeps the best lessons from the current application while preventing accidental duplication and subject drift.
