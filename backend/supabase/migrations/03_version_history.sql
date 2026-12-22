create table if not exists public.orchard_snapshots (
  id bigserial primary key,
  family_id uuid not null,
  version int not null,
  state jsonb not null,
  reason text not null default 'auto',
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists orchard_snapshots_family_idx on public.orchard_snapshots (family_id, created_at desc);
alter table public.orchard_snapshots enable row level security;
drop policy if exists snap_select on public.orchard_snapshots;
create policy snap_select on public.orchard_snapshots for select to authenticated using (public.orchard_is_member(family_id));
grant select on public.orchard_snapshots to authenticated;

create or replace function public.orchard_snapshot_trg() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if jsonb_array_length(coalesce(old.state->'children', '[]'::jsonb)) = 0 then return new; end if;
  if not exists (select 1 from public.orchard_snapshots where family_id = old.family_id and reason = 'auto' and created_at > now() - interval '6 hours') then
    insert into public.orchard_snapshots (family_id, version, state, reason, created_by) values (old.family_id, old.version, old.state, 'auto', new.updated_by);
    delete from public.orchard_snapshots where family_id = old.family_id and id not in (select id from public.orchard_snapshots where family_id = old.family_id order by created_at desc limit 30);
  end if;
  return new;
end $$;
drop trigger if exists orchard_snapshot on public.orchard_goal_state;
create trigger orchard_snapshot before update on public.orchard_goal_state for each row execute function public.orchard_snapshot_trg();

create or replace function public.orchard_snapshot_now(p_reason text default 'manual') returns bigint language plpgsql security definer set search_path = public as $$
declare fid uuid; s record; nid bigint;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() limit 1;
  if fid is null then raise exception 'no family'; end if;
  select * into s from public.orchard_goal_state where family_id = fid;
  if not found then return null; end if;
  insert into public.orchard_snapshots (family_id, version, state, reason, created_by) values (fid, s.version, s.state, left(coalesce(p_reason,'manual'), 40), auth.uid()) returning id into nid;
  delete from public.orchard_snapshots where family_id = fid and id not in (select id from public.orchard_snapshots where family_id = fid order by created_at desc limit 30);
  return nid;
end $$;
revoke all on function public.orchard_snapshot_now(text) from public, anon; grant execute on function public.orchard_snapshot_now(text) to authenticated;
create or replace function public.orchard_list_snapshots() returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'created_at', s.created_at, 'reason', s.reason, 'children', (select coalesce(jsonb_agg(c->>'name'), '[]'::jsonb) from jsonb_array_elements(coalesce(s.state->'children','[]'::jsonb)) c)) order by s.created_at desc), '[]'::jsonb)
  from public.orchard_snapshots s where s.family_id = (select family_id from public.orchard_members where user_id = auth.uid() limit 1) $$;
revoke all on function public.orchard_list_snapshots() from public, anon; grant execute on function public.orchard_list_snapshots() to authenticated;

-- AI adviser daily counter (used by functions/adviser)
create table if not exists public.orchard_adviser_usage (day date primary key, n int not null default 0);
alter table public.orchard_adviser_usage enable row level security;
create or replace function public.orchard_adviser_tick(cap int) returns boolean language plpgsql security definer set search_path = public as $$ declare c int; begin insert into public.orchard_adviser_usage (day, n) values (current_date, 1) on conflict (day) do update set n = orchard_adviser_usage.n + 1 returning n into c; return c <= cap; end $$;
revoke all on function public.orchard_adviser_tick(int) from public, anon, authenticated; grant execute on function public.orchard_adviser_tick(int) to service_role;
