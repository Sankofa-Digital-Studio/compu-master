# Student Browser Verification Flow

This is the repeatable verification path for the main student journeys on a deployed URL.

## Preconditions

- Deployment URL is reachable.
- Lecturer PIN is known.
- At least one rostered student exists for the target subject.
- A gate is released for that student in lecturer console.

## Browser Flow (Manual)

1. Open `/students?subject=n5` (or `cat`/`n6`), select student profile, click `Continue as this student`.
Expected result:
- Redirect to `/dashboard`.
- Student lock banner reflects selected student identity.

2. On dashboard, confirm readiness card and active gate are visible.
Expected result:
- No student list from other subjects.
- Recovery entry point is visible.
- If lecturer support exists, `Lecturer Support Assignment` section appears.

3. Open active gate (`/exam`), click `Start Locked Gate`, answer at least one question, then submit.
Expected result:
- Timer starts and gate remains locked.
- Submission returns a saved result with leak report/readiness.

4. Open recovery (`/practice`), complete all drills, then open support (`/practice/support`).
Expected result:
- Recovery context is aligned to the released assessment.
- Support page shows one consolidated support/evidence view for that gate.
- Lecturer-assigned support assets and note appear when assigned.

5. Go back to `/students` and click `Clear local lock`.
Expected result:
- Local identity clears.
- Server student session is revoked and cookie is removed.

## Event Assertions (Repeatable)

After the browser flow, run:

```bash
npm run verify:journey -- --baseUrl=https://<deployment-url> --teacherPin=<PIN> --studentCode=<student-code> --subjectCode=<cat|n5|n6> --assessmentId=<assessment-id>
```

Expected result:
- Script exits with `PASS`.
- Required tracked events are present:
  - `student_profile_locked`
  - `dashboard_opened`
  - `gate_started`
  - `gate_submitted`
  - `recovery_opened`
  - `support_pack_opened`
  - `recovery_completed`

If it fails, the missing events identify exactly which journey step broke.

