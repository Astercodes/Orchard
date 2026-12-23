-- Module 8: Social Life & Friendship in its own tables.
create table if not exists public.orchard_social_people (
  family_id uuid not null, child_id text not null, person_id text not null, name text, ring text, year int, kind text, health numeric, flag text, built text, met text, since text, notes text,
  primary key (family_id, child_id, person_id));
create table if not exists public.orchard_social_projects (
  family_id uuid not null, child_id text not null, project_id text not null, project text, kind text, date_from date, date_to date, size int, context text, rating numeric, detail jsonb,
  primary key (family_id, child_id, project_id));
create table if not exists public.orchard_social_skills (
  family_id uuid not null, child_id text not null, skill_id text not null, skill text, domain text, status text, base numeric, m1 numeric, m2 numeric, m3 numeric, detail jsonb,
  primary key (family_id, child_id, skill_id));
create table if not exists public.orchard_social_scenarios (
  family_id uuid not null, child_id text not null, scenario_id text not null, scenario text, date date, band text, confidence numeric, detail jsonb,
  primary key (family_id, child_id, scenario_id));
create table if not exists public.orchard_social_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb,
  primary key (family_id, child_id, journal, collection, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_social_people','orchard_social_projects','orchard_social_skills','orchard_social_scenarios','orchard_social_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_social(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_social_people where family_id = fid and child_id = cid;
  insert into public.orchard_social_people (family_id, child_id, person_id, name, ring, year, kind, health, flag, built, met, since, notes)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 200), left(e->>'ring', 80), public.orchard_num(e->>'year')::int, left(e->>'type', 80), public.orchard_num(e->>'health'), left(e->>'flag', 80), left(e->>'built', 500), left(e->>'met', 300), left(e->>'since', 80), left(e->>'notes', 2000)
  from jsonb_array_elements(coalesce(p->'people','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_social_projects where family_id = fid and child_id = cid;
  insert into public.orchard_social_projects (family_id, child_id, project_id, project, kind, date_from, date_to, size, context, rating, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'project', 300), left(e->>'type', 80), public.orchard_date(e->>'from'), public.orchard_date(e->>'to'), public.orchard_num(e->>'size')::int, left(e->>'context', 200), public.orchard_num(e->>'rating'), e
  from jsonb_array_elements(coalesce(p->'projects','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_social_skills where family_id = fid and child_id = cid;
  insert into public.orchard_social_skills (family_id, child_id, skill_id, skill, domain, status, base, m1, m2, m3, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'skill', 300), left(e->>'domain', 100), left(e->>'status', 80), public.orchard_num(e->>'base'), public.orchard_num(e->>'m1'), public.orchard_num(e->>'m2'), public.orchard_num(e->>'m3'), e
  from jsonb_array_elements(coalesce(p->'skills','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_social_scenarios where family_id = fid and child_id = cid;
  insert into public.orchard_social_scenarios (family_id, child_id, scenario_id, scenario, date, band, confidence, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'scenario', 300), public.orchard_date(e->>'date'), left(e->>'band', 40), public.orchard_num(e->>'conf'), e
  from jsonb_array_elements(coalesce(p->'scenarios','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_social_entries where family_id = fid and child_id = cid;
  insert into public.orchard_social_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(coalesce(e->>'collection', ''), 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_social(jsonb) from public, anon;
grant execute on function public.orchard_sync_social(jsonb) to authenticated;

create or replace function public.orchard_social_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  q as (select entry_id, detail from public.orchard_social_entries where family_id = (select family_id from fam) and child_id = p_child and journal = 'confidence' order by entry_id desc limit 1),
  cx as (select (v->>'c')::numeric c, (v->>'p')::numeric p from q, jsonb_each(coalesce(q.detail->'ctx', '{}')) x(k, v) where v->>'c' ~ '^[0-9.]+$' and v->>'p' ~ '^[0-9.]+$')
  select jsonb_build_object(
    'people', (select count(*) from public.orchard_social_people where family_id = (select family_id from fam) and child_id = p_child),
    'innermost', (select count(*) from public.orchard_social_people where family_id = (select family_id from fam) and child_id = p_child and ring like '1%'),
    'friendshipHealth', (select round(avg(health)::numeric, 1) from public.orchard_social_people where family_id = (select family_id from fam) and child_id = p_child and health is not null),
    'flagged', (select count(*) from public.orchard_social_people where family_id = (select family_id from fam) and child_id = p_child and coalesce(flag, '') not in ('', 'None')),
    'groupProjects', (select jsonb_build_object('count', count(*), 'rating', round(avg(rating)::numeric, 1)) from public.orchard_social_projects where family_id = (select family_id from fam) and child_id = p_child),
    'skills', (select count(*) from public.orchard_social_skills where family_id = (select family_id from fam) and child_id = p_child),
    'skillsByStatus', (select coalesce(jsonb_object_agg(status, n), '{}') from (select coalesce(nullif(status, ''), 'Not set') status, count(*) n from public.orchard_social_skills where family_id = (select family_id from fam) and child_id = p_child group by 1) s),
    'scenarios', (select count(*) from public.orchard_social_scenarios where family_id = (select family_id from fam) and child_id = p_child),
    'practice', (select count(*) from public.orchard_social_entries where family_id = (select family_id from fam) and child_id = p_child and journal = 'skills' and collection = 'practice'),
    'confidence', (select jsonb_build_object('quarter', (select entry_id from q), 'child', round(avg(c), 1), 'parent', round(avg(p), 1)) from cx where exists (select 1 from q)))
$$;
revoke all on function public.orchard_social_overview(text) from public, anon;
grant execute on function public.orchard_social_overview(text) to authenticated;
