-- supabase/tests/student_schema.test.sql
begin;
select plan(6);

select has_table('attempts');
select has_table('topic_mastery');
select col_is_pk('topic_mastery', ARRAY['student_id', 'topic_id']);
select fk_ok('attempts', 'question_id', 'questions', 'id');
select has_column('mock_results', 'breakdown');
-- attempts.elapsed_ms must reject negatives
select throws_ok(
  $$ insert into attempts (student_id, question_id, chosen, correct, elapsed_ms)
     values (gen_random_uuid(), gen_random_uuid(), 'A', true, -1) $$
);

select * from finish();
rollback;
