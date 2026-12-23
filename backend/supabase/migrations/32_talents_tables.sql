-- Module 13: Talents & Interests Discovery in its own tables.
create table if not exists public.orchard_talents_activities (
  family_id uuid not null, child_id text not null, activity_id text not null, name text, category text, status text, start date, notes text,
  primary key (family_id, child_id, activity_id));
create table if not exists public.orchard_talents_auditions (
  family_id uuid not null, child_id text not null, audition_id text not null, name text, discipline text, date date, level text, prep numeric, outcome text, detail jsonb,
  primary key (family_id, child_id, audition_id));
create table if not exists public.orchard_talents_performances (
  family_id uuid not null, child_id text not null, performance_id text not null, event text, discipline text, date date, level text, venue text, prep numeric, result text, detail jsonb,
  primary key (family_id, child_id, performance_id));
create table if not exists public.orchard_talents_mentors (
  family_id uuid not null, child_id text not null, kind text not null check (kind in ('profile','rating')), item_id text not null, name text, category text, discipline text, status text, date date, rating numeric, detail jsonb,
  primary key (family_id, child_id, kind, item_id));
create table if not exists public.orchard_talents_wall (
  family_id uuid not null, child_id text not null, wall_id text not null, name text, category text, level text, date date, what text, evidence text,
  primary key (family_id, child_id, wall_id));
create table if not exists public.orchard_talents_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb,
  primary key (family_id, child_id, journal, collection, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_talents_activities','orchard_talents_auditions','orchard_talents_performances','orchard_talents_mentors','orchard_talents_wall','orchard_talents_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_talents(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_talents_activities where family_id = fid and child_id = cid;
  insert into public.orchard_talents_activities (family_id, child_id, activity_id, name, category, status, start, notes)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 300), left(e->>'cat', 100), left(e->>'status', 80), public.orchard_date(e->>'start'), left(e->>'notes', 2000)
  from jsonb_array_elements(coalesce(p->'activities','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_talents_auditions where family_id = fid and child_id = cid;
  insert into public.orchard_talents_auditions (family_id, child_id, audition_id, name, discipline, date, level, prep, outcome, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 300), left(e->>'disc', 100), public.orchard_date(e->>'date'), left(e->>'level', 100), public.orchard_num(e->>'prep'), left(e->>'outcome', 100), e
  from jsonb_array_elements(coalesce(p->'auditions','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_talents_performances where family_id = fid and child_id = cid;
  insert into public.orchard_talents_performances (family_id, child_id, performance_id, event, discipline, date, level, venue, prep, result, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'event', 300), left(e->>'disc', 100), public.orchard_date(e->>'date'), left(e->>'level', 100), left(e->>'venue', 300), public.orchard_num(e->>'prep'), left(e->>'result', 300), e
  from jsonb_array_elements(coalesce(p->'performances','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_talents_mentors where family_id = fid and child_id = cid;
  insert into public.orchard_talents_mentors (family_id, child_id, kind, item_id, name, category, discipline, status, date, rating, detail)
  select fid, cid, e->>'kind', left(e->>'id', 60), left(coalesce(e->>'name', e->>'mentor'), 300), left(e->>'cat', 100), left(e->>'discipline', 100), left(e->>'status', 80), public.orchard_date(coalesce(e->>'date', e->>'started')), public.orchard_num(e->>'rating'), e
  from jsonb_array_elements(coalesce(p->'mentors','[]')) e where e->>'id' is not null and e->>'kind' in ('profile','rating') on conflict do nothing;

  delete from public.orchard_talents_wall where family_id = fid and child_id = cid;
  insert into public.orchard_talents_wall (family_id, child_id, wall_id, name, category, level, date, what, evidence)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 300), left(e->>'cat', 100), left(e->>'level', 100), public.orchard_date(e->>'date'), left(e->>'what', 1000), left(e->>'evidence', 500)
  from jsonb_array_elements(coalesce(p->'wall','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_talents_entries where family_id = fid and child_id = cid;
  insert into public.orchard_talents_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(coalesce(e->>'collection', ''), 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_talents(jsonb) from public, anon;
grant execute on function public.orchard_sync_talents(jsonb) to authenticated;

create or replace function public.orchard_talents_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1)
  select jsonb_build_object(
    'activities', (select jsonb_build_object('total', count(*), 'active', count(*) filter (where status = 'Active')) from public.orchard_talents_activities where family_id = (select family_id from fam) and child_id = p_child),
    'auditions', (select jsonb_build_object('total', count(*), 'selected', count(*) filter (where outcome in ('Selected', 'Accepted', 'Won', 'Passed'))) from public.orchard_talents_auditions where family_id = (select family_id from fam) and child_id = p_child),
    'performances', (select jsonb_build_object('total', count(*), 'last90', count(*) filter (where date >= current_date - 90)) from public.orchard_talents_performances where family_id = (select family_id from fam) and child_id = p_child),
    'wall', (select count(*) from public.orchard_talents_wall where family_id = (select family_id from fam) and child_id = p_child),
    'mentors', (select jsonb_build_object('count', count(*) filter (where kind = 'profile' and status = 'Active'), 'rating', round(avg(rating) filter (where kind = 'rating')::numeric, 1)) from public.orchard_talents_mentors where family_id = (select family_id from fam) and child_id = p_child),
    'disciplines', (select coalesce(jsonb_agg(d order by n desc), '[]') from (select discipline d, count(*) n from public.orchard_talents_performances where family_id = (select family_id from fam) and child_id = p_child and coalesce(discipline, '') <> '' group by 1 order by 2 desc limit 3) x))
$$;
revoke all on function public.orchard_talents_overview(text) from public, anon;
grant execute on function public.orchard_talents_overview(text) to authenticated;
