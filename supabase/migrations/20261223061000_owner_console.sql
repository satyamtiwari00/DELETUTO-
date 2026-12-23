create schema doloop_ops;
revoke all on schema doloop_ops from public, anon, authenticated;
create table doloop_ops.owner(id uuid primary key references auth.users on delete cascade, singleton boolean unique default true check(singleton) not null);
create table doloop_ops.blocked(id uuid primary key references auth.users on delete cascade);
create table doloop_ops.copy(key text primary key, body text not null check(length(body) between 1 and 1200), stamp timestamptz default now());
create table doloop_ops.inbox(id uuid primary key default gen_random_uuid(), sender uuid references auth.users on delete cascade not null, category text not null check(category in ('Bug','Feedback')), body text not null check(length(body) between 5 and 1200), stamp timestamptz default now(), resolved boolean default false);
create index on doloop_ops.inbox(sender,stamp);
create table doloop_ops.audit(stamp timestamptz default now(), action text not null, target text not null);
revoke all on all tables in schema doloop_ops from public,anon,authenticated;
-- Provision the verified owner separately via a trusted database administrator.
create function public.doloop_access() returns text language sql stable security definer set search_path='' as $$
 select case when auth.uid() is null then 'guest'
 when exists(select 1 from doloop_ops.blocked where id=auth.uid()) then 'blocked'
 when exists(select 1 from doloop_ops.owner o join auth.users u on o.id=u.id where o.id=auth.uid() and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<now())) then 'owner'
 else 'member' end
$$;
revoke all on function public.doloop_access() from public,anon;
grant execute on function public.doloop_access() to authenticated;
create policy cloud_access on public.workspace_drafts as restrictive for all to authenticated
 using ((select public.doloop_access()) <> 'blocked') with check ((select public.doloop_access()) <> 'blocked');
create function public.doloop_public_copy() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(key,body),'{}'::jsonb) from doloop_ops.copy
$$;
revoke all on function public.doloop_public_copy() from public;
grant execute on function public.doloop_public_copy() to anon,authenticated;
create function public.doloop_feedback(kind text, message text) returns void language plpgsql security definer set search_path='' as $$
begin
 if public.doloop_access() not in ('owner','member') then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
 if (select count(*) from doloop_ops.inbox where sender=auth.uid() and stamp>now()-interval '1 hour')>=5 then raise exception 'limit'; end if;
 insert into doloop_ops.inbox(sender,category,body) values(auth.uid(),kind,btrim(message));
end $$;
revoke all on function public.doloop_feedback(text,text) from public,anon;
grant execute on function public.doloop_feedback(text,text) to authenticated;
create function public.doloop_admin(op text default 'read', subject text default '', val text default '', page_no integer default 0) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if public.doloop_access()<>'owner' then raise insufficient_privilege; end if;
 if op='read' then
 return jsonb_build_object(
 'total',(select count(*) from auth.users),
 'recent',(select count(*) from auth.users where last_sign_in_at>=now()-interval '7 days'),
 'blocked',(select count(*) from doloop_ops.blocked),
 'drafts',(select count(*) from public.workspace_drafts),
 'revised',(select count(*) from public.workspace_drafts where revision>1),
 'open',(select count(*) from doloop_ops.inbox where not resolved),
 'people',(select coalesce(jsonb_agg(x),'[]') from (select u.id,u.email,u.email_confirmed_at is not null as verified,u.last_sign_in_at as seen,u.id=auth.uid() as owner,b.id is not null as blocked from auth.users u left join doloop_ops.blocked b on u.id=b.id where strpos(lower(u.email),lower(left(subject,200)))>0 order by u.created_at desc,u.id limit 30 offset 30*greatest(0,least(page_no,100000))) x),
 'activity',(select coalesce(jsonb_agg(x),'[]') from (select challenge_id as name,count(*) as drafts,count(*) filter(where revision>1) as revised from public.workspace_drafts group by challenge_id order by count(*) desc limit 100) x),
 'inbox',(select coalesce(jsonb_agg(x),'[]') from (select id,category,body,stamp,resolved from doloop_ops.inbox order by resolved,stamp desc limit 100) x),
 'logs',(select coalesce(jsonb_agg(x),'[]') from (select * from doloop_ops.audit order by stamp desc limit 40) x),
 'copy',public.doloop_public_copy());
 elsif op in ('block','unblock') then
 if subject::uuid=auth.uid() then raise exception 'owner protected'; end if;
 if op='block' then insert into doloop_ops.blocked values(subject::uuid) on conflict do nothing;
 else delete from doloop_ops.blocked where id=subject::uuid; end if;
 elsif op in ('resolve','reopen') then
 update doloop_ops.inbox set resolved=(op='resolve') where id=subject::uuid;
 if not found then raise exception 'missing'; end if;
 elsif op='publish' and subject ~ '^(notice|path-(web|design|communication)|task-[a-z0-9-]{1,80}|challenge-[a-z0-9-]{1,80})$' then
 if btrim(val)='' then delete from doloop_ops.copy where key=subject;
 else insert into doloop_ops.copy(key,body) values(subject,btrim(val)) on conflict(key) do update set body=excluded.body,stamp=now(); end if;
 else raise exception 'unknown action'; end if;
 insert into doloop_ops.audit(action,target) values(op,subject);
 return 'true'::jsonb;
end $$;
revoke all on function public.doloop_admin(text,text,text,integer) from public,anon;
grant execute on function public.doloop_admin(text,text,text,integer) to authenticated;
