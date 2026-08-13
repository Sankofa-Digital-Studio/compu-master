create table if not exists public.subject_streams (
  id text primary key,
  title text not null,
  route_prefix text not null,
  data_scope text not null unique,
  exam_board text not null,
  allow_ieb boolean not null default false,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.learner_profiles (
  id uuid primary key default gen_random_uuid(),
  subject_stream_id text not null references public.subject_streams(id),
  learner_code text not null,
  allocated_number text not null,
  display_name text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(subject_stream_id, learner_code),
  unique(subject_stream_id, allocated_number)
);

create table if not exists public.learner_attempts (
  id uuid primary key default gen_random_uuid(),
  learner_profile_id uuid not null references public.learner_profiles(id),
  subject_stream_id text not null references public.subject_streams(id),
  assessment_id text not null,
  readiness_band text not null,
  score numeric,
  total numeric,
  leak_counts jsonb not null default '{}'::jsonb,
  recommended_focus jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now()
);

create table if not exists public.source_artifacts (
  id uuid primary key default gen_random_uuid(),
  subject_stream_id text not null references public.subject_streams(id),
  artifact_type text not null,
  source_path text not null,
  checksum text,
  readiness text not null default 'draft',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_handoffs (
  id uuid primary key default gen_random_uuid(),
  subject_stream_id text references public.subject_streams(id),
  agent_name text not null,
  reason text not null,
  context_to_provide text not null,
  expected_return text not null,
  reasoning_level text not null,
  credit_saving_purpose text not null,
  created_at timestamptz not null default now()
);

alter table public.subject_streams enable row level security;
alter table public.learner_profiles enable row level security;
alter table public.learner_attempts enable row level security;
alter table public.source_artifacts enable row level security;
alter table public.agent_handoffs enable row level security;

-- This application currently enforces learner and lecturer access in its server routes.
-- Keep Data API roles closed until subject-specific Supabase Auth policies are designed and tested.
revoke all on table public.subject_streams from anon, authenticated;
revoke all on table public.learner_profiles from anon, authenticated;
revoke all on table public.learner_attempts from anon, authenticated;
revoke all on table public.source_artifacts from anon, authenticated;
revoke all on table public.agent_handoffs from anon, authenticated;

create index if not exists learner_profiles_subject_stream_idx
  on public.learner_profiles(subject_stream_id);

create index if not exists learner_attempts_profile_idx
  on public.learner_attempts(learner_profile_id, submitted_at desc);

create index if not exists source_artifacts_subject_stream_idx
  on public.source_artifacts(subject_stream_id, readiness);

insert into public.subject_streams (id, title, route_prefix, data_scope, exam_board, allow_ieb, status)
values
  ('computer-practice', 'Computer Practice N5/N6 and CAT', '/', 'computer-practice', 'Nated/NSC', false, 'live'),
  ('financial-accounting-n4', 'Financial Accounting N4', '/accounting-n4', 'financial-accounting-n4', 'Nated', false, 'draft'),
  ('ebm-n6', 'Entrepreneurship and Business Management N6', '/ebm-n6', 'ebm-n6', 'Nated', false, 'draft'),
  ('nsc-mathematics-grade-12', 'NSC Mathematics Grade 12', '/maths-grade-12', 'nsc-mathematics-grade-12', 'CAPS/IEB', true, 'draft')
on conflict (id) do update set
  title = excluded.title,
  route_prefix = excluded.route_prefix,
  data_scope = excluded.data_scope,
  exam_board = excluded.exam_board,
  allow_ieb = excluded.allow_ieb,
  status = excluded.status,
  updated_at = now();
