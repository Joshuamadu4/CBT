-- supabase/tests/content_schema.test.sql
begin;
select plan(7);

select has_table('subjects');
select has_table('topics');
select has_table('questions');
select has_table('question_images');
select col_is_pk('questions', 'id');
select fk_ok('topics', 'subject_id', 'subjects', 'id');
select has_column('topics', 'exam_weight');

select * from finish();
rollback;
