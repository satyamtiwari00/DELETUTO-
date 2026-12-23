-- Daily AI Mentor limit. Stores only a per-user request count per day.
create table public.mentor_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  requests integer not null default 0,
  primary key (user_id, day)
);

alter table public.mentor_usage enable row level security;
revoke all on table public.mentor_usage from public, anon, authenticated;

-- Counts one request. False once this user (30) or the whole site (500) hits today's limit.
create function public.use_mentor_quota()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  today date := (statement_timestamp() at time zone 'utc')::date;
  used integer;
begin
  if uid is null or coalesce(auth.jwt()->'app_metadata'->>'provider', '') <> 'google' then
    raise insufficient_privilege;
  end if;
  if (select coalesce(sum(requests), 0) from public.mentor_usage where day = today) >= 500 then
    return false;
  end if;
  insert into public.mentor_usage as m (user_id, day, requests) values (uid, today, 1)
    on conflict (user_id, day) do update set requests = m.requests + 1 where m.requests < 30
    returning m.requests into used;
  return used is not null;
end;
$$;
revoke all on function public.use_mentor_quota() from public, anon;
grant execute on function public.use_mentor_quota() to authenticated;
