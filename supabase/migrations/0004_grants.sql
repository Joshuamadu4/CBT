-- supabase/migrations/0004_grants.sql
-- RLS filters which ROWS a role sees, but a role still needs base table
-- privileges (GRANT) to touch the table at all. Grant the minimum each role
-- needs; the RLS policies in 0001/0003 then confine access to allowed rows.

-- Content + shared templates: readable by anon and authenticated.
grant select on subjects, topics, questions, question_images, mock_exams
  to anon, authenticated;

-- Student-owned tables: authenticated gets the DML its policies allow.
-- attempts is append-only -> select + insert only (no update/delete), which
-- reinforces the append-only guarantee at the privilege level too.
grant select, insert on attempts to authenticated;
grant select, insert on mock_results to authenticated;
grant select, insert, update on profiles to authenticated;
grant select, insert, update on topic_mastery to authenticated;
grant select, insert, update on study_plans to authenticated;
