# Platform Environment Template

Use these values when connecting the education intervention platform to Vercel and Supabase.

Do not expose service-role values in browser variables.

```env
TEACHER_ACCESS_PIN_HASH_SHA256=
TEACHER_ACCESS_PIN=
INTERVENTION_DATA_DIR=./data
LOG_LEVEL=info
APP_ENV=staging
ALLOWED_ORIGINS=http://localhost:3000
IDEMPOTENCY_TTL_SECONDS=7200
STUDENT_ATTEMPT_MAX_SECONDS=5400
TEACHER_SESSION_TTL_SECONDS=28800
STUDENT_SESSION_TTL_SECONDS=1209600
FEATURE_RISKY_RECOVERY_ENABLED=true
FEATURE_SUPPORT_ASSIGNMENTS_ENABLED=true
FEATURE_ISSUE_REPORTING_ENABLED=true
PILOT_COHORT_ENFORCED=false
PILOT_ALLOWED_STUDENT_CODES=
PILOT_ALLOWED_ALLOCATED_NUMBERS=
RESULTS_PUBLISH_MODE=live

# Supabase-ready production persistence for new subject environments.
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_DB_URL=
```

Vercel connection:

- Existing local project link: `.vercel/project.json`
- Current linked Vercel project name: `computer-master-class`
- Use `npm run deploy:preview` for preview deploys.
- Use `npm run deploy:prod` only when production release is explicitly requested.
- On this Windows environment, use `NODE_OPTIONS=--use-system-ca` if the Vercel CLI reports certificate validation failures.

Supabase connection:

- Local config scaffold: `supabase/config.toml`
- First migration: `supabase/migrations/20260521000000_education_intervention_platform.sql`
- External Supabase project linking requires a Supabase access token in non-interactive terminals.
- Project ref supplied for this setup: `mwmijgovvfwezuypvmtc`

PowerShell setup:

```powershell
.\scripts\setup-supabase-local.ps1 -ProjectRef "mwmijgovvfwezuypvmtc" -AccessToken "<paste-token-for-this-run>"
```

Or set a temporary environment variable:

```powershell
$env:SUPABASE_ACCESS_TOKEN="<paste-token-for-this-session>"
.\scripts\setup-supabase-local.ps1 -ProjectRef "mwmijgovvfwezuypvmtc" -SkipLogin
```

Connection verification:

```powershell
npm run verify:platform-connections
```

The verifier reports only presence/readiness. It never prints Supabase or Vercel secret values.
