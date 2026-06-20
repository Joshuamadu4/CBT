-- supabase/migrations/0003_rls.sql
-- profiles: owner can read + update own row; insert own row.
create policy "own profile select" on profiles for select using (auth.uid() = id);
create policy "own profile insert" on profiles for insert with check (auth.uid() = id);
create policy "own profile update" on profiles for update using (auth.uid() = id);

-- attempts: append-only. select + insert own rows; NO update/delete policy.
create policy "own attempts select" on attempts for select using (auth.uid() = student_id);
create policy "own attempts insert" on attempts for insert with check (auth.uid() = student_id);

-- topic_mastery: full ownership (server reconciles via upsert).
create policy "own mastery select" on topic_mastery for select using (auth.uid() = student_id);
create policy "own mastery insert" on topic_mastery for insert with check (auth.uid() = student_id);
create policy "own mastery update" on topic_mastery for update using (auth.uid() = student_id);

-- study_plans: full ownership.
create policy "own plan select" on study_plans for select using (auth.uid() = student_id);
create policy "own plan insert" on study_plans for insert with check (auth.uid() = student_id);
create policy "own plan update" on study_plans for update using (auth.uid() = student_id);

-- mock_results: select + insert own rows.
create policy "own results select" on mock_results for select using (auth.uid() = student_id);
create policy "own results insert" on mock_results for insert with check (auth.uid() = student_id);
