-- supabase/migrations/0002_student.sql
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  target_subjects uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  chosen text not null,
  correct boolean not null,
  elapsed_ms integer not null check (elapsed_ms >= 0),
  ts timestamptz not null default now()
);
create index attempts_student_idx on attempts(student_id, ts);

create table topic_mastery (
  student_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references topics(id) on delete cascade,
  score numeric not null check (score >= 0 and score <= 1),
  attempts integer not null default 0 check (attempts >= 0),
  updated_at timestamptz not null default now(),
  primary key (student_id, topic_id)
);

create table study_plans (
  student_id uuid primary key references auth.users(id) on delete cascade,
  plan jsonb not null default '{}',
  generated_at timestamptz not null default now()
);

create table mock_exams (
  id uuid primary key default gen_random_uuid(),
  subject_set uuid[] not null,
  config jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table mock_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  mock_id uuid not null references mock_exams(id) on delete cascade,
  score integer not null check (score >= 0 and score <= 400),
  breakdown jsonb not null default '{}',
  ts timestamptz not null default now()
);
create index mock_results_student_idx on mock_results(student_id, ts);

-- Enable RLS now; policies are added in migration 0003 (Task 4).
alter table profiles enable row level security;
alter table attempts enable row level security;
alter table topic_mastery enable row level security;
alter table study_plans enable row level security;
alter table mock_exams enable row level security;
alter table mock_results enable row level security;

-- mock_exams are shared templates: world-readable, service-role writable.
create policy "mock exams are public" on mock_exams for select using (true);
