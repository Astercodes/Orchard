-- Module 5: Routine & Discipline Hub in its own tables.
create table if not exists public.orchard_routine_tasks (
  family_id uuid not null, child_id text not null, period text not null check (period in ('morning','evening')), task_id text not null,
  task text, owner text, mins int, screen text, priority text, notes text, primary key (family_id, child_id, period, task_id));
create table if not exists public.orchard_routine_pilot (
  family_id uuid not null, child_id text not null, pilot_id text not null, date date, done text, missed text, mins int, rate int, notes text, primary key (family_id, child_id, pilot_id));
create table if not exists public.orchard_routine_checks (
  family_id uuid not null, child_id text not null, date date not null, period text not null check (period in ('morning','evening')), task_id text not null, done boolean not null,
  primary key (family_id, child_id, date, period, task_id));
create table if not exists public.orchard_routine_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, category text, score numeric, detail jsonb,
  primary key (family_id, child_id, journal, entry_id));
create table if not exists public.orchard_routine_stickers (
  family_id uuid not null, child_id text not null, cell text not null, earned boolean not null, primary key (family_id, child_id, cell));
create table if not exists public.orchard_routine_agreements (
  family_id uuid not null, child_id text not null, kind text not null check (kind in ('charter','screen')), date date, review date, version int, detail jsonb, primary key (family_id, child_id, kind));

do $$ declare t text; begin
  foreach t in array array['orchard_routine_tasks','orchard_routine_pilot','orchard_routine_checks','orchard_routine_entries','orchard_routine_stickers','orchard_routine_agreements'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_routine(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_routine_tasks where family_id = fid and child_id = cid;
  insert into public.orchard_routine_tasks (family_id, child_id, period, task_id, task, owner, mins, screen, priority, notes)
  select fid, cid, e->>'period', left(e->>'id', 60), left(e->>'task', 400), left(e->>'owner', 80), public.orchard_num(e->>'mins')::int, left(e->>'screen', 40), left(e->>'pri', 40), left(e->>'notes', 1000)
  from jsonb_array_elements(coalesce(p->'tasks','[]')) e where e->>'id' is not null and e->>'period' in ('morning','evening') on conflict do nothing;
  delete from public.orchard_routine_pilot where family_id = fid and child_id = cid;
  insert into public.orchard_routine_pilot (family_id, child_id, pilot_id, date, done, missed, mins, rate, notes)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'done', 120), left(e->>'missed', 400), public.orchard_num(e->>'mins')::int, public.orchard_num(e->>'rate')::int, left(e->>'notes', 1000)
  from jsonb_array_elements(coalesce(p->'pilot','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_routine_checks where family_id = fid and child_id = cid;
  insert into public.orchard_routine_checks (family_id, child_id, date, period, task_id, done)
  select fid, cid, public.orchard_date(e->>'date'), e->>'period', left(e->>'task', 60), coalesce((e->>'done')::boolean, false)
  from jsonb_array_elements(coalesce(p->'checks','[]')) e where public.orchard_date(e->>'date') is not null and e->>'period' in ('morning','evening') on conflict do nothing;

  delete from public.orchard_routine_entries where family_id = fid and child_id = cid;
  insert into public.orchard_routine_entries (family_id, child_id, journal, entry_id, collection, date, title, category, score, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(e->>'collection', 40), public.orchard_date(e->>'date'), left(e->>'title', 400), left(e->>'category', 120), public.orchard_num(e->>'score'), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  delete from public.orchard_routine_stickers where family_id = fid and child_id = cid;
  insert into public.orchard_routine_stickers (family_id, child_id, cell, earned)
  select fid, cid, left(k.key, 40), (k.value = 'true'::jsonb) from jsonb_each(coalesce(p->'stickerGrid','{}')) k;
  delete from public.orchard_routine_agreements where family_id = fid and child_id = cid;
  insert into public.orchard_routine_agreements (family_id, child_id, kind, date, review, version, detail)
  select fid, cid, e->>'kind', public.orchard_date(coalesce(e->>'established', e->>'date')), public.orchard_date(e->>'review'), public.orchard_num(e->>'version')::int, e->'detail'
  from jsonb_array_elements(coalesce(p->'agreements','[]')) e where e->>'kind' in ('charter','screen') on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_routine(jsonb) from public, anon;
grant execute on function public.orchard_sync_routine(jsonb) to authenticated;

create or replace function public.orchard_routine_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  en as (select * from public.orchard_routine_entries where family_id = (select family_id from fam) and child_id = p_child),
  praise as (select count(*) n from en where journal = 'praise' and collection = 'daily' and date >= current_date - 30),
  inc as (select count(*) n, count(*) filter (where score >= 4) serious from en where journal = 'incident' and collection = 'incidents' and date >= current_date - 30),
  chk as (select count(*) total, count(*) filter (where done) done from public.orchard_routine_checks where family_id = (select family_id from fam) and child_id = p_child and date >= current_date - 7),
  pil as (select count(*) n, round(avg(rate)::numeric, 1) rate, round(avg(mins)::numeric) mins from public.orchard_routine_pilot where family_id = (select family_id from fam) and child_id = p_child)
  select jsonb_build_object(
    'praise30', (select n from praise), 'incidents30', (select n from inc), 'serious30', (select serious from inc),
    'praiseToIncident', (select case when i.n > 0 then round(p.n::numeric / i.n, 1) end from praise p, inc i),
    'weekChecks', (select jsonb_build_object('done', done, 'total', total) from chk),
    'pilot', (select jsonb_build_object('days', n, 'rate', rate, 'minutes', mins) from pil),
    'stars', (select count(*) from public.orchard_routine_stickers where family_id = (select family_id from fam) and child_id = p_child and earned),
    'meetings', (select count(*) from en where journal = 'meeting' and collection = 'meetings'),
    'openActions', (select count(*) from en where journal = 'meeting' and collection = 'actions' and coalesce(detail->>'status', '') not in ('Done', 'done', 'Complete', 'Completed')),
    'routineTasks', (select count(*) from public.orchard_routine_tasks where family_id = (select family_id from fam) and child_id = p_child),
    'charterReview', (select review from public.orchard_routine_agreements where family_id = (select family_id from fam) and child_id = p_child and kind = 'charter'),
    'incidentsByCategory', coalesce((select jsonb_agg(jsonb_build_object('category', category, 'n', n) order by n desc) from (select category, count(*) n from en where journal = 'incident' and collection = 'incidents' and date >= current_date - 90 group by category) x), '[]'::jsonb))
$$;
revoke all on function public.orchard_routine_overview(text) from public, anon;
grant execute on function public.orchard_routine_overview(text) to authenticated;
