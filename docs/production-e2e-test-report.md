# Production E2E Test Report

| ID | Test area | Cypress coverage | Production risk guarded | Priority |
| --- | --- | --- | --- | --- |
| E2E-01 | Public route readiness | Visits `/`, `/n5-gates`, `/n6-gates`, `/resources/nated6-learner-gates`, and checks `/api/health`. | Site shell, N5 gate page, live N6 gate page, generated N6 learner resource, and health route must stay available after release. | High |
| E2E-02 | N6 live gate catalog | Checks `/api/intervention/catalog?subjectCode=n6` for `n6-module2-source`, `n6-module3-answer-engine`, `n6-module4-command-sim`, and `n6-module5-security`. | N6 source-led gates must remain wired into the live learner assessment flow, not only generated as files. | Critical |
| E2E-03 | N6 resource delivery | Checks `/api/intervention/assets/nated6-learner-gates` content type and body. | Generated learner resources must be served by the production asset route. | High |
| E2E-04 | Student identity redaction | Public N6 student roster must hide `allocatedNumber` and device fields. | Learners must not see or reuse other learners' private access codes or device metadata. | Critical |
| E2E-05 | Wrong-code rejection | Student claim with `WRONG-CODE` for `N6001` must return `403 invalid_access_code`. | Prevents cross-profile access and brute-force profile reuse. | Critical |
| E2E-06 | Valid N6 learner access | Student claim with the correct allocated/access number opens an N6 learner session and can read the N6 catalog. | Confirms the security checks do not block legitimate learners. | Critical |
| E2E-07 | N6 attempt telemetry | Claimed N6 learner starts and submits `n6-module2-source`, `n6-module3-answer-engine`, `n6-module4-command-sim`, and `n6-module5-security`, then teacher reads `gate_started` and `gate_submitted` events with leak identifier metadata for each gate. | Confirms every promoted N6 source-led gate is not only visible but records learner progression, submission, readiness, and leak evidence. | Critical |
| E2E-08 | Teacher-only roster detail | Teacher login can read full N6 roster details and admin data. | Confirms lecturer workflows still work while public learner views stay redacted. | High |

## Execution

Run as a production-mode check:

```bash
npm run test:e2e:cypress
```

The runner builds the production output, starts `next start` on a local port with a temporary `INTERVENTION_DATA_DIR`, then runs Cypress against the production server. This keeps the E2E suite close to production behavior without mutating the repo `data/` store. Set `CYPRESS_SKIP_BUILD=1` only when CI has already produced a fresh `.next` build for the same commit.
