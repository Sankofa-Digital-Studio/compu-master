# Computer Master Class

Next.js app for controlled N5/N6/CAT student intervention flows with lecturer-only release and support controls.

## Core Commands

```bash
npm run dev
npm run lint
npm run build
npm run release
npm run validate:env
npm run validate:migrations
npm run seed:mvp
npm run test:smoke
npm run test:contract
npm run test:e2e
npm run test:load-sanity
npm run metrics:hourly
npm run go-no-go
npm run backup:db
npm run verify:rollback
```

## Release Hardening

- `npm run release` now runs lint + build before deploy.
- Production release (`main`/`prod`) requires `TEACHER_ACCESS_PIN_HASH_SHA256`.
- Production release blocks default teacher pin value.

## Student Journey Verification

- Manual browser flow checklist: `docs/student-browser-verification-flow.md`
- Event-backed assertion script:

```bash
npm run verify:journey -- --baseUrl=https://<deployment-url> --teacherPin=<PIN> --studentCode=<student-code> --subjectCode=<cat|n5|n6> --assessmentId=<assessment-id>
```

## Pilot Playbooks

- Lecturer SOP: `docs/lecturer-marking-sop.md`
- Student quickstart: `docs/student-pilot-quickstart.md`
- Lecturer quickstart: `docs/lecturer-quickstart.md`
- Pilot rollout controls: `docs/pilot-rollout-control.md`
- Go/No-Go checklist: `docs/go-no-go-checklist.md`
- Hotfix SLA: `docs/hotfix-sla.md`
- Support rota: `docs/support-rota-pilot.md`
- Release notes: `docs/release-notes-pilot-v1.md`


- Hotfix and rollback policy: docs/release-hotfix-policy.md
