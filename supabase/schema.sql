-- Cloud copy of each user's progress: one row per user, holding the same JSON
-- document as localStorage and backup files (StoredAppData).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

comment on table public.user_progress is 'Quran Vocab progress (StoredAppData JSON), one row per user.';

-- Row Level Security: a signed-in user can only read and write their own row.
-- The primary key on user_id already indexes the column used by the policies.
alter table public.user_progress enable row level security;

-- Least privilege: anonymous visitors get nothing; no client can delete rows
-- (a row disappears with its account, through the foreign key cascade).
revoke all on public.user_progress from anon, authenticated;
grant select, insert, update on public.user_progress to authenticated;

create policy "Users read their own progress"
  on public.user_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users create their own progress"
  on public.user_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update their own progress"
  on public.user_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
