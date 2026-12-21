-- Private, explicitly synced working text; not submission, chat, or evidence storage.
create table public.workspace_drafts (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  challenge_id text not null check (challenge_id ~ '^[a-z][a-z0-9-]{0,79}$'),
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and snapshot ?& array['version', 'notes', 'stepsDone', 'practiceSource']
    and snapshot - array['version', 'notes', 'stepsDone', 'practiceSource'] = '{}'::jsonb
    and snapshot->'version' = '1'::jsonb
    and jsonb_typeof(snapshot->'notes') = 'string'
    and length(snapshot->>'notes') <= 8000
    and jsonb_typeof(snapshot->'stepsDone') = 'array'
    and jsonb_array_length(snapshot->'stepsDone') <= 200
    and not jsonb_path_exists(snapshot, '$.stepsDone[*] ? (@.type() != "string")')
    and (
      snapshot->'practiceSource' = 'null'::jsonb or (
        jsonb_typeof(snapshot->'practiceSource') = 'object'
        and (snapshot->'practiceSource') ?& array['html', 'css']
        and (snapshot->'practiceSource') - array['html', 'css'] = '{}'::jsonb
        and jsonb_typeof(snapshot->'practiceSource'->'html') = 'string'
        and jsonb_typeof(snapshot->'practiceSource'->'css') = 'string'
        and length(snapshot->'practiceSource'->>'html') <= 12000
        and length(snapshot->'practiceSource'->>'css') <= 12000
      )
    )
    and octet_length(snapshot::text) <= 133000
  ),
  revision integer not null default 1,
  updated_at timestamptz not null default statement_timestamp(),
  primary key (user_id, challenge_id)
);

alter table public.workspace_drafts enable row level security;
revoke all on table public.workspace_drafts from public, anon, authenticated;
grant select on table public.workspace_drafts to authenticated;
grant insert (user_id, challenge_id, snapshot), update (snapshot) on table public.workspace_drafts to authenticated;

create policy "Read own workspace drafts" on public.workspace_drafts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Insert own workspace drafts" on public.workspace_drafts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own workspace drafts" on public.workspace_drafts
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.set_workspace_draft_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := statement_timestamp();
  return new;
end;
$$;
revoke all on function public.set_workspace_draft_revision() from public, anon, authenticated;
create trigger set_workspace_draft_revision before update on public.workspace_drafts
  for each row execute function public.set_workspace_draft_revision();
