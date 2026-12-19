-- Apply once to the connected Supabase database before enabling lab login.
create table public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null check (course_id = 'python-fundamentals'),
  kind text not null check (kind in ('lesson', 'quiz', 'practice')),
  item_id text not null check (length(item_id) between 1 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, course_id, kind, item_id)
);
alter table public.learning_progress enable row level security;
revoke all on public.learning_progress from anon;
grant select, insert, update, delete on public.learning_progress to authenticated;
create policy "Read own learning progress" on public.learning_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Insert own learning progress" on public.learning_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own learning progress" on public.learning_progress
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Delete own learning progress" on public.learning_progress
  for delete to authenticated using ((select auth.uid()) = user_id);
