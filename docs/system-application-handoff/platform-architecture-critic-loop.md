# Platform Architecture Critic Loop

Decision: use one shared-engine platform with isolated-subject environments.

This means Computer Practice, Financial Accounting N4, Entrepreneurship and Business Management N6, and NSC Mathematics Grade 12 share the same intervention engine, but each subject keeps its own content, mark logic, leak codes, source manifest, and examiner-thinking examples.

## Devil's Advocate

Argument against one shared platform:

- A single platform can become too broad and may accidentally mix Computer Practice evidence logic with Accounting, EBM, and Mathematics.
- If route structure and data scopes are weak, learners may see the wrong subject or lecturers may mark with the wrong rubric.
- Subject-specific exam logic can be flattened into generic wording, which would damage mark-worthy answer training.

Argument against fully separate projects:

- Four separate projects would duplicate access/session logic, lecturer controls, source manifests, deployment scripts, and recovery patterns.
- Quality would drift because each subject would develop its own version of progression, marking, and recovery.
- More Vercel/Supabase projects means more operational overhead before the learning model is proven.

Chosen path:

- Keep one shared-engine platform.
- Keep every subject as an isolated-subject environment.
- Use subject-scoped data, subject-specific leak codes, subject-specific examiner-thinking modules, and subject-specific source manifests.
- Split into separate Vercel/Supabase projects later only when branding, institution privacy, traffic, or contractual boundaries require it.

## Pass 1: Structure Review

Weakness found:

- The first plan could be misread as bundling all subjects into one mixed content environment.
- Supabase and Vercel were mentioned as services, but the repo needed concrete connection scaffolding.
- The future subjects did not yet have local subject-pack folders.

Improvement:

- Added a platform registry in `src/lib/educationPlatform.ts` with one live Computer Practice environment and three isolated subject-pack environments.
- Added repo-ready Supabase config and a first migration with subject-scoped tables.
- Added scaffolded subject packs under `subjects/`.

## Pass 2: Teaching And Marking Review

Compare to Pass 1:

- The architecture now separates subject environments, but teaching quality could still drift unless the subject packs require examiner-thinking and leak logic.

Weakness found:

- Accounting, EBM, and Mathematics need different mark-worthy answer rules.
- IEB can contaminate non-NSC streams if not explicitly blocked.
- ChatGPT/Codex handoffs can be skipped if they only live in the general operating document.

Improvement:

- Each scaffolded subject manifest includes the ChatGPT/Codex handoff block.
- Each learner hub includes CBT framing and the ELIM 15 -> ELIM 18 -> Level 4 -> Level 5 progression.
- The platform registry explicitly sets `allowIeb: false` for non-NSC subjects and `allowIeb: true` only for NSC Mathematics Grade 12.
- IEB is always expanded as Independent Examination Board in handoff guidance so future agents do not confuse it with another progression label.

## Pass 3: Integration And Risk Review

Compare to Pass 2:

- The subject-pack boundary is now explicit, but the app still needs a guardrail that catches accidental drift.

Weakness found:

- A future implementer could delete a subject pack or remove RLS from the Supabase migration without noticing.
- The external GitHub, Vercel, and Supabase account connections may still require authentication outside the repo.

Improvement:

- Added `scripts/platform-architecture-contract.mjs` to verify subject packs, platform registry, handoff blocks, progression, Supabase tables, and RLS.
- Kept the live app runtime catalog unchanged so the current Computer Practice routes are not polluted by unfinished Accounting, EBM, or Mathematics streams.
- Documented that the current work is repo-ready architecture scaffolding, not a false claim that external Supabase/GitHub accounts have been authenticated.

Agent handoff reminder:

- Agent required: ChatGPT only when new source-heavy subject artifacts are needed before Codex integration.
- Agent required: Codex when the subject pack is ready for route, data, contract, and deployment wiring.

## Final Architecture Rule

Use one shared-engine platform with isolated-subject environments.

Do not mix subject assumptions. Do not duplicate the entire app per subject unless privacy, branding, institutional ownership, or scale makes that necessary.

## June 2026 Hardening Follow-Up

Pass 1 weakness:

- The platform scaffolding did not distinguish a linked local project from a fully authenticated Supabase/Vercel connection.
- Dependency audit exposed high-severity findings in the original Next.js pin.

Pass 2 improvement:

- Added `verify:platform-connections` to report Git, Vercel link metadata, Supabase local link state, and required environment-variable presence without exposing secrets.
- Updated Next.js and `eslint-config-next` together to the patched `16.2.9` release.
- Scoped Next's nested PostCSS dependency to `8.5.10`, removing the remaining audit finding without using npm's destructive Next 9 downgrade recommendation.

Pass 3 guardrail:

- Supabase tables keep RLS enabled and explicitly revoke `anon` and `authenticated` access until real subject/institution policies are designed and tested.
- Supabase `.temp` link state and `.env` files are ignored by Git.
- External connection claims require the strict connection verifier plus a successful remote migration check; local config alone is not proof of a live connection.
