-- Module 6: Health Vault in its own tables. Medical data: readable only by the family's members, like everything else.
create table if not exists public.orchard_health_profile (
  family_id uuid not null, child_id text not null, blood text, rh text, sex text, detail jsonb, primary key (family_id, child_id));
create table if not exists public.orchard_health_vaccinations (
  family_id uuid not null, child_id text not null, record_id text not null, kind text not null check (kind in ('log','schedule','travel','school')),
  vaccine text, brand text, dose text, date date, status text, batch text, detail jsonb, primary key (family_id, child_id, kind, record_id));
create table if not exists public.orchard_health_allergens (
  family_id uuid not null, child_id text not null, allergen_id text not null, allergen text, type text, confirmed text, severity text, epi text, notes text, primary key (family_id, child_id, allergen_id));
create table if not exists public.orchard_health_reactions (
  family_id uuid not null, child_id text not null, reaction_id text not null, date date, trigger text, severity text, epi text, outcome text, detail jsonb, primary key (family_id, child_id, reaction_id));
create table if not exists public.orchard_health_medications (
  family_id uuid not null, child_id text not null, med_id text not null, name text, dose text, route text, frequency text, start_date date, end_date date, condition text, status text, detail jsonb, primary key (family_id, child_id, med_id));
create table if not exists public.orchard_health_sleep (
  family_id uuid not null, child_id text not null, night_id text not null, date date, bed text, wake text, hours numeric, quality numeric, wakings numeric, screen text, notes text, primary key (family_id, child_id, night_id));
create table if not exists public.orchard_health_fitness (
  family_id uuid not null, child_id text not null, session_id text not null, date date, activity text, type text, minutes numeric, intensity text, enjoyed text, primary key (family_id, child_id, session_id));
create table if not exists public.orchard_health_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb, primary key (family_id, child_id, journal, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_health_profile','orchard_health_vaccinations','orchard_health_allergens','orchard_health_reactions','orchard_health_medications','orchard_health_sleep','orchard_health_fitness','orchard_health_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_health(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_health_profile where family_id = fid and child_id = cid;
  insert into public.orchard_health_profile values (fid, cid, left(p->'profile'->>'blood', 10), left(p->'profile'->>'rh', 10), left(p->'profile'->>'sex', 30), p->'profile');

  delete from public.orchard_health_vaccinations where family_id = fid and child_id = cid;
  insert into public.orchard_health_vaccinations (family_id, child_id, record_id, kind, vaccine, brand, dose, date, status, batch, detail)
  select fid, cid, left(e->>'id', 60), e->>'kind', left(e->>'vac', 200), left(e->>'brand', 120), left(e->>'dose', 60), public.orchard_date(e->>'date'), left(e->>'status', 60), left(e->>'batch', 80), e
  from jsonb_array_elements(coalesce(p->'vaccinations','[]')) e where e->>'id' is not null and e->>'kind' in ('log','schedule','travel','school') on conflict do nothing;
  delete from public.orchard_health_allergens where family_id = fid and child_id = cid;
  insert into public.orchard_health_allergens (family_id, child_id, allergen_id, allergen, type, confirmed, severity, epi, notes)
  select fid, cid, left(e->>'id', 60), left(e->>'allergen', 200), left(e->>'type', 80), left(e->>'confirm', 80), left(e->>'sev', 60), left(e->>'epi', 60), left(e->>'notes', 2000)
  from jsonb_array_elements(coalesce(p->'allergens','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_health_reactions where family_id = fid and child_id = cid;
  insert into public.orchard_health_reactions (family_id, child_id, reaction_id, date, trigger, severity, epi, outcome, detail)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'trigger', 300), left(e->>'sev', 60), left(e->>'epi', 60), left(e->>'outcome', 300), e
  from jsonb_array_elements(coalesce(p->'reactions','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_health_medications where family_id = fid and child_id = cid;
  insert into public.orchard_health_medications (family_id, child_id, med_id, name, dose, route, frequency, start_date, end_date, condition, status, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'name', 200), left(e->>'dose', 100), left(e->>'route', 60), left(e->>'freq', 100), public.orchard_date(e->>'start'), public.orchard_date(e->>'end'), left(e->>'cond', 200), left(e->>'status', 60), e
  from jsonb_array_elements(coalesce(p->'medications','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_health_sleep where family_id = fid and child_id = cid;
  insert into public.orchard_health_sleep (family_id, child_id, night_id, date, bed, wake, hours, quality, wakings, screen, notes)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'bed', 20), left(e->>'wake', 20), public.orchard_num(e->>'hours'), public.orchard_num(e->>'quality'), public.orchard_num(e->>'wakings'), left(e->>'screen', 60), left(e->>'notes', 1000)
  from jsonb_array_elements(coalesce(p->'sleep','[]')) e where e->>'id' is not null on conflict do nothing;
  delete from public.orchard_health_fitness where family_id = fid and child_id = cid;
  insert into public.orchard_health_fitness (family_id, child_id, session_id, date, activity, type, minutes, intensity, enjoyed)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'activity', 200), left(e->>'type', 80), public.orchard_num(e->>'minutes'), left(e->>'intensity', 60), left(e->>'enjoyed', 60)
  from jsonb_array_elements(coalesce(p->'fitness','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_health_entries where family_id = fid and child_id = cid;
  insert into public.orchard_health_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(e->>'collection', 40), public.orchard_date(e->>'date'), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_health(jsonb) from public, anon;
grant execute on function public.orchard_sync_health(jsonb) to authenticated;

create or replace function public.orchard_health_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1),
  sl as (select hours, quality from public.orchard_health_sleep where family_id = (select family_id from fam) and child_id = p_child and date >= current_date - 14),
  fi as (select minutes, date from public.orchard_health_fitness where family_id = (select family_id from fam) and child_id = p_child and date >= current_date - 7),
  due as (select detail from public.orchard_health_entries where family_id = (select family_id from fam) and child_id = p_child and journal = 'vacc' and collection = 'due')
  select jsonb_build_object(
    'activeMeds', (select count(*) from public.orchard_health_medications where family_id = (select family_id from fam) and child_id = p_child and status in ('Active', 'PRN (as needed)')),
    'allergens', (select count(*) from public.orchard_health_allergens where family_id = (select family_id from fam) and child_id = p_child),
    'epiAllergens', (select count(*) from public.orchard_health_allergens where family_id = (select family_id from fam) and child_id = p_child and coalesce(epi, '') ilike 'yes%'),
    'reactionsYear', (select count(*) from public.orchard_health_reactions where family_id = (select family_id from fam) and child_id = p_child and date >= current_date - 365),
    'vaccinesGiven', (select count(*) from public.orchard_health_vaccinations where family_id = (select family_id from fam) and child_id = p_child and kind = 'log'),
    'vaccinesDue', (select count(*) from due where coalesce(detail->>'booked', '') in ('', 'No', 'no')),
    'sleep', (select jsonb_build_object('nights', count(*), 'hours', round(avg(hours)::numeric, 1), 'quality', round(avg(quality)::numeric, 1)) from sl),
    'fitness', (select jsonb_build_object('sessions', count(*), 'minutes', coalesce(sum(minutes), 0)) from fi),
    'bloodType', (select nullif(blood || coalesce(rh, ''), '') from public.orchard_health_profile where family_id = (select family_id from fam) and child_id = p_child))
$$;
revoke all on function public.orchard_health_overview(text) from public, anon;
grant execute on function public.orchard_health_overview(text) to authenticated;
