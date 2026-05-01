# 24-Hour Release Bundle (02 May 2026, 03:00)

## Objective
Expose true student readiness with no spoon-feeding path, while preserving lecturer control and intervention traceability.

## Bundle A (Now - 6h): Control + Integrity
1. Keep full-site maintenance blocker active (`isBlocking=true` default).
2. Restrict normal student access until release window.
3. Preserve existing usage evidence and uploaded records (no DB wipe due to real attempt history).
4. Use lecturer/owner bypass for build validation and data loading only.

## Bundle B (6h - 14h): Marks + Risk Truth
1. Load N5/N6 marks into profile store.
2. Normalize broken student codes before persistence.
3. Apply N6 weighting model:
   - Assignment out of 100, weight 20%
   - Test 1 out of 100, weight 30%
   - Test 2 out of 70, weight 50%
4. Generate strict risk flags from marks plus behavioural evidence:
   - `critical`: low marks + low persistence
   - `at_risk`: decent marks but brittle transfer
   - `watch`: near-ready but unstable under novelty

## Bundle C (14h - 24h): Deep-End Intervention
1. Enforce unfamiliar task injection for every group.
2. Disable guided-first flow; require first independent attempt.
3. Force theory interpretation prompts with short written definitions.
4. Gate progression on correction quality, not completion count.

## Brainstormed Intervention (Educator Lens, 30+ years)
1. Productive struggle protocol:
   - Minimum 12-minute independent solve time before help request.
   - If abandoned early, student repeats with narrower clue, not full demonstration.
2. Transfer drills:
   - Same concept, altered context, different tool path.
   - Goal: reduce compartmentalized thinking.
3. OneNote reconstruction cycle:
   - Students rebuild notes from memory after guided session.
   - Lecturer scores note structure: headings, steps, rationale, checks.
4. Word/formatting resilience:
   - Timed layout corrections with no template.
   - Mark deductions for cosmetic-only focus without instruction compliance.
5. Theory discipline:
   - Define, interpret, apply sequence (D-I-A) per question.
   - No marks for copied definitions without contextual use.

## N5 Focus
1. Persistence and independent solving under uncertainty.
2. OneNote fundamentals and retrieval practice.
3. Word layout and instruction-following under timed pressure.
4. File management and evidence capture (`PrintScreen` + naming + placement).

## N6 Focus
1. Maintain Excel strength while injecting unfamiliar variants.
2. Raise Word and OneNote execution quality to N6 standard.
3. Improve theory interpretation and technical explanation depth.

## Publish Criteria
1. Maintenance mode active and bypass controlled.
2. Marks loaded and verified.
3. Risk tags visible in lecturer workflow.
4. At least one deep-end path per weak domain (Word, OneNote, Theory, transfer).
