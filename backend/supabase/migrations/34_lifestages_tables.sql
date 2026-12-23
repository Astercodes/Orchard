-- Module 14: Life Stages & Family Essentials in its own tables.
create table if not exists public.orchard_lifestages_basics (family_id uuid not null, child_id text not null, detail jsonb, primary key (family_id, child_id));
create table if not exists public.orchard_lifestages_milestones (
  family_id uuid not null, child_id text not null, milestone_id text not null, milestone text, domain text, month int, typical text, status text, date date, notes text,
  primary key (family_id, child_id, milestone_id));
create table if not exists public.orchard_lifestages_incidents (
  family_id uuid not null, child_id text not null, incident_id text not null, date date, what text, kind text, severity text, status text, reported text, detail jsonb,
  primary key (family_id, child_id, incident_id));
create table if not exists public.orchard_lifestages_careers (
  family_id uuid not null, child_id text not null, career_id text not null, career text, interest numeric, status text, route text, why text,
  primary key (family_id, child_id, career_id));
create table if not exists public.orchard_lifestages_trips (
  family_id uuid not null, child_id text not null, trip_id text not null, topic text, destination text, depart date, back date, status text, budget numeric, detail jsonb,
  primary key (family_id, child_id, trip_id));
-- Identity documents: type, issuer and dates only. The document number itself is not copied into a column table.
create table if not exists public.orchard_lifestages_ids (
  family_id uuid not null, child_id text not null, doc_id text not null, kind text, name text, issuer text, issued date, expiry date, stored_at text,
  primary key (family_id, child_id, doc_id));
create table if not exists public.orchard_lifestages_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb,
  primary key (family_id, child_id, journal, collection, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_lifestages_basics','orchard_lifestages_milestones','orchard_lifestages_incidents','orchard_lifestages_careers','orchard_lifestages_trips','orchard_lifestages_ids','orchard_lifestages_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_lifestages(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_lifestages_basics where family_id = fid and child_id = cid;
  insert into public.orchard_lifestages_basics values (fid, cid, p->'basics');

  delete from public.orchard_lifestages_milestones where family_id = fid and child_id = cid;
  insert into public.orchard_lifestages_milestones (family_id, child_id, milestone_id, milestone, domain, month, typical, status, date, notes)
  select fid, cid, left(e->>'id', 60), left(e->>'milestone', 400), left(e->>'domain', 120), public.orchard_num(e->>'m')::int, left(e->>'typical', 120), left(e->>'status', 80), public.orchard_date(e->>'date'), left(e->>'notes', 2000)
  from jsonb_array_elements(coalesce(p->'milestones','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_lifestages_incidents where family_id = fid and child_id = cid;
  insert into public.orchard_lifestages_incidents (family_id, child_id, incident_id, date, what, kind, severity, status, reported, detail)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'what', 2000), left(e->>'kind', 120), left(e->>'sev', 80), left(e->>'status', 80), left(e->>'reported', 200), e
  from jsonb_array_elements(coalesce(p->'incidents','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_lifestages_careers where family_id = fid and child_id = cid;
  insert into public.orchard_lifestages_careers (family_id, child_id, career_id, career, interest, status, route, why)
  select fid, cid, left(e->>'id', 60), left(e->>'career', 300), public.orchard_num(e->>'interest'), left(e->>'status', 80), left(e->>'route', 1000), left(e->>'why', 1000)
  from jsonb_array_elements(coalesce(p->'careers','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_lifestages_trips where family_id = fid and child_id = cid;
  insert into public.orchard_lifestages_trips (family_id, child_id, trip_id, topic, destination, depart, back, status, budget, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'topic', 300), left(e->>'dest', 300), public.orchard_date(e->>'depart'), public.orchard_date(e->>'back'), left(e->>'status', 80), public.orchard_num(e->>'budget'), e
  from jsonb_array_elements(coalesce(p->'trips','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_lifestages_ids where family_id = fid and child_id = cid;
  insert into public.orchard_lifestages_ids (family_id, child_id, doc_id, kind, name, issuer, issued, expiry, stored_at)
  select fid, cid, left(e->>'id', 60), left(e->>'type', 120), left(e->>'name', 300), left(e->>'issuer', 300), public.orchard_date(e->>'issued'), public.orchard_date(e->>'expiry'), left(e->>'where', 300)
  from jsonb_array_elements(coalesce(p->'ids','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_lifestages_entries where family_id = fid and child_id = cid;
  insert into public.orchard_lifestages_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(coalesce(e->>'collection', ''), 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_lifestages(jsonb) from public, anon;
grant execute on function public.orchard_sync_lifestages(jsonb) to authenticated;

create or replace function public.orchard_lifestages_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1)
  select jsonb_build_object(
    'milestones', (select jsonb_build_object('total', count(*), 'achieved', count(*) filter (where status = 'Achieved'), 'watching', count(*) filter (where status in ('Watching', 'Not yet'))) from public.orchard_lifestages_milestones where family_id = (select family_id from fam) and child_id = p_child),
    'incidents', (select jsonb_build_object('total', count(*), 'open', count(*) filter (where coalesce(status, '') not in ('Resolved', 'Closed'))) from public.orchard_lifestages_incidents where family_id = (select family_id from fam) and child_id = p_child),
    'careers', (select jsonb_build_object('count', count(*), 'interest', round(avg(interest)::numeric, 1)) from public.orchard_lifestages_careers where family_id = (select family_id from fam) and child_id = p_child),
    'trips', (select jsonb_build_object('upcoming', count(*) filter (where depart >= current_date), 'budget', coalesce(sum(budget) filter (where depart >= current_date), 0), 'next', min(depart) filter (where depart >= current_date)) from public.orchard_lifestages_trips where family_id = (select family_id from fam) and child_id = p_child),
    'ids', (select jsonb_build_object('total', count(*), 'expired', count(*) filter (where expiry < current_date), 'expiringSoon', count(*) filter (where expiry >= current_date and expiry < current_date + 180), 'nextExpiry', min(expiry) filter (where expiry >= current_date)) from public.orchard_lifestages_ids where family_id = (select family_id from fam) and child_id = p_child))
$$;
revoke all on function public.orchard_lifestages_overview(text) from public, anon;
grant execute on function public.orchard_lifestages_overview(text) to authenticated;
