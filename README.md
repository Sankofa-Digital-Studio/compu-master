# Computer Master Class

Next.js app for controlled N5/N6/CAT student intervention flows with lecturer-only release and support controls.

## Core Commands

```bash
npm run dev
npm run lint
npm run build
npm run release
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

