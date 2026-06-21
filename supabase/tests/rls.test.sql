-- supabase/tests/rls.test.sql
begin;
select plan(3);

-- Seed two users and a published question to reference.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.dev'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.dev');
insert into subjects (id, name) values ('33333333-3333-3333-3333-333333333333', 'Maths');
insert into topics (id, subject_id, name) values
  ('44444444-4444-4444-4444-444444444444', '33333333-3333-3333-3333-333333333333', 'Algebra');
insert into questions (id, topic_id, stem, options, answer, status) values
  ('55555555-5555-5555-5555-555555555555', '44444444-4444-4444-4444-444444444444',
   '1+1?', '["1","2"]'::jsonb, '2', 'published');

-- Act as user A and insert an attempt.
set local role authenticated;
-- This Supabase build's auth.uid() reads the singular request.jwt.claim.sub GUC;
-- set both the singular and plural forms so the test is robust across versions.
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
insert into attempts (student_id, question_id, chosen, correct, elapsed_ms)
  values ('11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-555555555555', '2', true, 1200);
select is( (select count(*)::int from attempts), 1, 'user A sees their own attempt' );

-- attempts is append-only: the authenticated role has neither an UPDATE grant
-- nor an UPDATE policy, so an update is rejected outright (42501).
select throws_ok( $$ update attempts set chosen = '1' $$, '42501' );

-- Switch to user B: must NOT see user A's attempt.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is( (select count(*)::int from attempts), 0, 'user B cannot see user A attempts' );

select * from finish();
rollback;
