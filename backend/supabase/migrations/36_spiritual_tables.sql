-- Module 15: Spiritual Development in its own tables, with the four steps applied in the same migration.
create table if not exists public.orchard_spiritual_questions (
  family_id uuid not null, child_id text not null, question_id text not null, question text, category text, asked_from text, date date, status text, detail jsonb,
  primary key (family_id, child_id, question_id));
create table if not exists public.orchard_spiritual_practice (
  family_id uuid not null, child_id text not null, practice_id text not null, date date, type text, minutes numeric, with_whom text, calm numeric, detail jsonb,
  primary key (family_id, child_id, practice_id));
create table if not exists public.orchard_spiritual_gatherings (
  family_id uuid not null, child_id text not null, gathering_id text not null, date date, kind text, name text, place text, welcome numeric, detail jsonb,
  primary key (family_id, child_id, gathering_id));
create table if not exists public.orchard_spiritual_rites (
  family_id uuid not null, child_id text not null, kind text not null check (kind in ('rite','festival')), item_id text not null, name text, tradition text, status text, date date, cost numeric, detail jsonb,
  primary key (family_id, child_id, kind, item_id));
create table if not exists public.orchard_spiritual_giving (
  family_id uuid not null, child_id text not null, giving_id text not null, date date, what text, kind text, recipient text, amount numeric, child_part text, detail jsonb,
  primary key (family_id, child_id, giving_id));
create table if not exists public.orchard_spiritual_entries (
  family_id uuid not null, child_id text not null, journal text not null, entry_id text not null, collection text, date date, title text, detail jsonb,
  primary key (family_id, child_id, journal, collection, entry_id));

do $$ declare t text; begin
  foreach t in array array['orchard_spiritual_questions','orchard_spiritual_practice','orchard_spiritual_gatherings','orchard_spiritual_rites','orchard_spiritual_giving','orchard_spiritual_entries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.orchard_is_member(family_id))', t || '_read', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop; end $$;

create or replace function public.orchard_sync_spiritual(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare fid uuid; cid text;
begin
  select family_id into fid from public.orchard_members where user_id = auth.uid() and role = 'parent' limit 1;
  if fid is null then raise exception 'only a parent in a family can sync'; end if;
  cid := left(p->>'child_id', 60); if cid is null or cid = '' then raise exception 'child id missing'; end if;
  if pg_column_size(p) > 8000000 then raise exception 'payload too large'; end if;

  delete from public.orchard_spiritual_questions where family_id = fid and child_id = cid;
  insert into public.orchard_spiritual_questions (family_id, child_id, question_id, question, category, asked_from, date, status, detail)
  select fid, cid, left(e->>'id', 60), left(e->>'question', 500), left(e->>'cat', 100), left(e->>'from', 100), public.orchard_date(e->>'date'), left(e->>'status', 80), e
  from jsonb_array_elements(coalesce(p->'questions','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_spiritual_practice where family_id = fid and child_id = cid;
  insert into public.orchard_spiritual_practice (family_id, child_id, practice_id, date, type, minutes, with_whom, calm, detail)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'type', 100), public.orchard_num(e->>'mins'), left(e->>'with', 100), public.orchard_num(e->>'calm'), e
  from jsonb_array_elements(coalesce(p->'practice','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_spiritual_gatherings where family_id = fid and child_id = cid;
  insert into public.orchard_spiritual_gatherings (family_id, child_id, gathering_id, date, kind, name, place, welcome, detail)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'kind', 100), left(e->>'what', 300), left(e->>'place', 300), public.orchard_num(e->>'enjoy'), e
  from jsonb_array_elements(coalesce(p->'gatherings','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_spiritual_rites where family_id = fid and child_id = cid;
  insert into public.orchard_spiritual_rites (family_id, child_id, kind, item_id, name, tradition, status, date, cost, detail)
  select fid, cid, e->>'kind', left(e->>'id', 60), left(e->>'name', 300), left(e->>'tradition', 100), left(e->>'status', 80), public.orchard_date(e->>'date'), public.orchard_num(e->>'cost'), e
  from jsonb_array_elements(coalesce(p->'rites','[]')) e where e->>'id' is not null and e->>'kind' in ('rite','festival') on conflict do nothing;

  delete from public.orchard_spiritual_giving where family_id = fid and child_id = cid;
  insert into public.orchard_spiritual_giving (family_id, child_id, giving_id, date, what, kind, recipient, amount, child_part, detail)
  select fid, cid, left(e->>'id', 60), public.orchard_date(e->>'date'), left(e->>'what', 300), left(e->>'kind', 100), left(e->>'to', 300), public.orchard_num(e->>'amount'), left(e->>'child', 100), e
  from jsonb_array_elements(coalesce(p->'giving','[]')) e where e->>'id' is not null on conflict do nothing;

  delete from public.orchard_spiritual_entries where family_id = fid and child_id = cid;
  insert into public.orchard_spiritual_entries (family_id, child_id, journal, entry_id, collection, date, title, detail)
  select fid, cid, left(e->>'journal', 40), left(e->>'id', 80), left(coalesce(e->>'collection', ''), 40), public.orchard_date(coalesce(e->>'date', e->>'id')), left(e->>'title', 400), e->'detail'
  from jsonb_array_elements(coalesce(p->'entries','[]')) e where e->>'id' is not null and e->>'journal' is not null on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.orchard_sync_spiritual(jsonb) from public, anon;
grant execute on function public.orchard_sync_spiritual(jsonb) to authenticated;

create or replace function public.orchard_spiritual_overview(p_child text) returns jsonb
language sql security definer stable set search_path = public as $$
  with fam as (select family_id from public.orchard_members where user_id = auth.uid() limit 1)
  select jsonb_build_object(
    'questions', (select jsonb_build_object('total', count(*), 'open', count(*) filter (where status is distinct from 'Settled for now')) from public.orchard_spiritual_questions where family_id = (select family_id from fam) and child_id = p_child),
    'practice', (select jsonb_build_object('sessions', count(*), 'minutes30', coalesce(sum(minutes) filter (where date >= current_date - 29 and date <= current_date), 0), 'calm', round(avg(calm), 1)) from public.orchard_spiritual_practice where family_id = (select family_id from fam) and child_id = p_child),
    'gatherings', (select jsonb_build_object('total', count(*), 'last90', count(*) filter (where date >= current_date - 90 and date <= current_date), 'welcome', round(avg(welcome), 1)) from public.orchard_spiritual_gatherings where family_id = (select family_id from fam) and child_id = p_child),
    'rites', (select jsonb_build_object('total', count(*), 'done', count(*) filter (where status = 'Done'), 'next', min(date) filter (where date >= current_date and (kind = 'festival' or status not in ('Done', 'Not for us')))) from public.orchard_spiritual_rites where family_id = (select family_id from fam) and child_id = p_child),
    'giving', (select jsonb_build_object('count', count(*), 'thisYear', coalesce(sum(amount) filter (where date >= date_trunc('year', current_date)), 0), 'total', coalesce(sum(amount), 0)) from public.orchard_spiritual_giving where family_id = (select family_id from fam) and child_id = p_child));
$$;
revoke all on function public.orchard_spiritual_overview(text) from public, anon;
grant execute on function public.orchard_spiritual_overview(text) to authenticated;
