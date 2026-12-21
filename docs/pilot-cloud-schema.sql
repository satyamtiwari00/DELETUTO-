begin;
create table public.doloop_pilot_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1250000)
);
alter table public.doloop_pilot_progress enable row level security;
revoke all on public.doloop_pilot_progress from public, anon, authenticated;
grant select, insert, update (revision, data) on public.doloop_pilot_progress to authenticated;
create policy "Owners can read pilot progress" on public.doloop_pilot_progress
 for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners can create pilot progress" on public.doloop_pilot_progress
 for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners can update pilot progress" on public.doloop_pilot_progress
 for update to authenticated using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);
commit;
