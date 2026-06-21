-- supabase/tests/student_schema.test.sql
begin;
select plan(6);

select has_table('attempts');
select has_table('topic_mastery');
select col_is_pk('topic_mastery', ARRAY['student_id', 'topic_id']);
select fk_ok('attempts', 'question_id', 'questions', 'id');
select has_column('mock_results', 'breakdown');

-- Seed valid FK targets so the negative-elapsed insert is rejected by the
-- CHECK constraint (23514), not by a foreign-key violation (23503).
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'check@test.dev');
insert into subjects (id, name) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Maths');
insert into topics (id, subject_id, name) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Algebra');
insert into questions (id, topic_id, stem, options, answer) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'cccccccc-cccc-cccc-cccc-cccccccccccc',
   'q', '["1","2"]'::jsonb, '2');

-- attempts.elapsed_ms must reject negatives with a check_violation (23514).
-- Two-arg throws_ok asserts the SQLSTATE only (the 3rd positional arg would be
-- read as the expected error *message*, not a description).
select throws_ok(
  $$ insert into attempts (student_id, question_id, chosen, correct, elapsed_ms)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'A', true, -1) $$,
  '23514'
);

select * from finish();
rollback;
