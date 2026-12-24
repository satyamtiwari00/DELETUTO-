-- Defence in depth: these tables are reached only through SECURITY DEFINER functions
-- owned by the table owner, which bypasses RLS. No policies means no direct access.
alter table doloop_ops.owner enable row level security;
alter table doloop_ops.blocked enable row level security;
alter table doloop_ops.copy enable row level security;
alter table doloop_ops.inbox enable row level security;
alter table doloop_ops.audit enable row level security;
