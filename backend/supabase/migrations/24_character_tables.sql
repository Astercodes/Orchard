-- Module 9: Character & Values OS in its own tables.
create table if not exists public.orchard_character_kindness (
  family_id uuid not null, child_id text not null, act_id text not null, did text, date date, who text, anonymous text, knew text, hard text, feel text, impact text,
  primary key (family_id, child_id, act_id));
create table if not exists public.orchard_character_service (
  family_id uuid not null, child_id text not null, service_id text not null, org text, date date, kind text, area text, hours numeric, people numeric, verified text, depth text, detail jsonb,
  primary key (family_id, child_id, service_id));
create table if not exists public.orchard_character_gratitude (
  family_id uuid not null, child_id text not null, gratitude_id text not null, date date, mood text, grateful text, person text, detail jsonb,
  primary key (family_id, child_id, gratitude_id));
create table if not exists public.orchard_character_integrity (
  family_id uuid not null, child_id text not null, integrity_id text not null, what text, date date, context text, proud text, repair text, detail jsonb,
  primary key (family_id, child_id, integrity_id));
create table if not exists public.orchard_character_virtue_reviews (
  family_id uuid not null, child_id text not null, review_id text not null, virtue text, week date, rating numeric, detail jsonb,
  primary key (family_id, child_id, review_id));
create table if not exists public.orchard_character_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb,
  primary key (family_id, child_id, journal, collection, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_character_kindness','orchard_character_service','orchard_character_gratitude','orchard_character_integrity','orchard_character_virtue_reviews','orchard_character_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_character(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_character_kindness where family_id = fid and child_id = cid;
  insert into public.orchard_character_kindness (family_id, child_id, act_id, did, date, who, anonymous, knew, hard, feel, impact)
  select fid, cid, left(e->>'id', 60), left(e->>'did', 1000), public.orchard_date(e->>'date'), left(e->>'who', 300), left(e->>'anon', 40), left(e->>'knew', 40), left(e->>'hard', 1000), left(e->>'feel', 1000), left(e->>'impact', 1000)
  from jsonb_array_elements(coalesce(p->'kindness','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_character_service where family_id = fid and child_id = cid;
  insert into public.orchard_character_service (family_id, child_id, service_id, org, date, kind, area, hours, people, verified, depth, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'org', 300), public.orchard_date(e->>'date'), left(e->>'type', 100), left(e->>'area', 100), public.orchard_num(e->>'hours'), public.orchard_num(e->>'people'), left(e->>'verified', 80), left(e->>'depth', 80), e
  from jsonb_array_elements(coalesce(p->'service','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_character_gratitude where family_id = fid and child_id = cid;
  insert into public.orchard_character_gratitude (family_id, child_id, gratitude_id, date, mood, grateful, person, detail)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'mood', 80), left(e->>'grateful', 2000), left(e->>'person', 300), e
  from jsonb_array_elements(coalesce(p->'gratitude','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_character_integrity where family_id = fid and child_id = cid;
  insert into public.orchard_character_integrity (family_id, child_id, integrity_id, what, date, context, proud, repair, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'what', 2000), public.orchard_date(e->>'date'), left(e->>'ctx', 200), left(e->>'proud', 40), left(e->>'repair', 40), e
  from jsonb_array_elements(coalesce(p->'integrity','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_character_virtue_reviews where family_id = fid and child_id = cid;
  insert into public.orchard_character_virtue_reviews (family_id, child_id, review_id, virtue, week, rating, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'virtue', 100), public.orchard_date(e->>'week'), public.orchard_num(e->>'rating'), e
  from jsonb_array_elements(coalesce(p->'virtueReviews','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_character_entries where family_id = fid and child_id = cid;
  insert into public.orchard_character_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(coalesce(e->>'collection', ''), 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_character(jsonb) from public, anon;
grant execute on function public.orchard_sync_character(jsonb) to authenticated;

create or replace function public.orchard_character_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1)
  select jsonb_build_object(
    'kindness', (select jsonb_build_object('count', count(*), 'last30', count(*) filter (where date >= current_date - 30), 'anonymous', count(*) filter (where lower(coalesce(anonymous, '')) = 'yes')) from public.orchard_character_kindness where family_id = (select family_id from fam) and child_id = p_child),
    'service', (select jsonb_build_object('sessions', count(*), 'hours', coalesce(sum(hours), 0), 'people', coalesce(sum(people), 0), 'verified', count(*) filter (where coalesce(verified, '') not in ('', 'No'))) from public.orchard_character_service where family_id = (select family_id from fam) and child_id = p_child),
    'serviceGoal', (select nullif(detail #>> '{}', '')::numeric from public.orchard_character_entries where family_id = (select family_id from fam) and child_id = p_child and journal = 'service' and collection = 'goal' and detail #>> '{}' ~ '^[0-9.]+$' limit 1),
    'gratitude', (select jsonb_build_object('count', count(*), 'last30', count(*) filter (where date >= current_date - 30)) from public.orchard_character_gratitude where family_id = (select family_id from fam) and child_id = p_child),
    'integrity', (select jsonb_build_object('count', count(*), 'repaired', count(*) filter (where lower(coalesce(repair, '')) = 'yes')) from public.orchard_character_integrity where family_id = (select family_id from fam) and child_id = p_child),
    'virtueRating', (select round(avg(rating)::numeric, 1) from public.orchard_character_virtue_reviews where family_id = (select family_id from fam) and child_id = p_child and rating is not null),
    'virtueReviews', (select count(*) from public.orchard_character_virtue_reviews where family_id = (select family_id from fam) and child_id = p_child))
$$;
revoke all on function public.orchard_character_overview(text) from public, anon;
grant execute on function public.orchard_character_overview(text) to authenticated;
