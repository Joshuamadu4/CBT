-- supabase/migrations/0001_content.sql
create type difficulty as enum ('easy', 'medium', 'hard');
create type question_status as enum ('draft', 'published');

create table subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subjects(id) on delete cascade,
  name text not null,
  exam_weight numeric not null default 1 check (exam_weight >= 0),
  created_at timestamptz not null default now(),
  unique (subject_id, name)
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references topics(id) on delete cascade,
  stem text not null,
  options jsonb not null,
  answer text not null,
  explanation text not null default '',
  difficulty difficulty not null default 'medium',
  status question_status not null default 'draft',
  created_at timestamptz not null default now()
);
create index questions_topic_idx on questions(topic_id);
create index questions_status_idx on questions(status);

create table question_images (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions(id) on delete cascade,
  storage_path text not null
);

-- Content is world-readable, but only published questions are exposed.
alter table subjects enable row level security;
alter table topics enable row level security;
alter table questions enable row level security;
alter table question_images enable row level security;

create policy "subjects are public" on subjects for select using (true);
create policy "topics are public" on topics for select using (true);
create policy "published questions are public" on questions
  for select using (status = 'published');
create policy "images of published questions are public" on question_images
  for select using (
    exists (select 1 from questions q where q.id = question_id and q.status = 'published')
  );
