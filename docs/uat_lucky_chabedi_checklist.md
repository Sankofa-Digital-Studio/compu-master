# UAT Checklist: Lucky N5 and Chabedi N6

## Scope
- Persona 1: Lucky (`N5-N5004`)
- Persona 2: Chabedi (`N6-N6002`)
- Paths: landing -> student access -> dashboard -> active gate -> pass/fail outcomes -> recovery -> support

## URL Sequence
1. `/`
2. `/students?subject=n5` or `/students?subject=n6`
3. `/dashboard?subject=n5` or `/dashboard?subject=n6`
4. `/exam?subject=n5` or `/exam?subject=n6`
5. `/practice?subject=n5` or `/practice?subject=n6`
6. `/practice/support?subject=n5` or `/practice/support?subject=n6`

## Pass Criteria
- Profile lock succeeds and persists.
- Dashboard shows `Priority Marks Snapshot` in first viewport.
- Readiness + top leaks + progression status visible without opening secondary sections.
- If gate pass threshold reached, progression state indicates release readiness.
- Resource menu links open dedicated pages (no inline clutter requirement).

## Fail Criteria
- If gate score low, dashboard shows `Why Progression Is Blocked`.
- Recovery required state appears with explicit next actions.
- Recovery completion updates progression inputs (events + guidance).
- No silent failures; sync/auth/data errors show specific messages.

## Data Validation
- N5 marks:
  - `N5-N5001`: 78, 22, 21
  - `N5-N5002`: 85, 13, 40
  - `N5-N5003`: 81, 24, 44
  - `N5-N5004`: 85, 41, 37
- N6 marks:
  - `N6-N6001`: 91, 38, 37
  - `N6-N6002`: 93, 35, 55.3

## Roster Integrity
- Active roster only visible in student access.
- Legacy duplicate identities flagged inactive.
- Lecturer can deactivate/activate identities in Admin -> Roster Review.

## Sign-off
- Lucky N5 full cycle pass/fail tested: [ ]
- Chabedi N6 full cycle pass/fail tested: [ ]
- Lecturer review complete: [ ]
