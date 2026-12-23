-- Module 15: Bible reading and verse memorisation get their own table (passages to memorise, reading plans, chapters read).
create table if not exists public.orchard_spiritual_bible (
  family_id uuid not null, child_id text not null, kind text not null check (kind in ('verse','plan','read')), item_id text not null, book text, chapter int, reference text, status text, date date, detail jsonb,
  primary key (family_id, child_id, kind, item_id));
alter table public.orchard_spiritual_bible enable row level security;
drop policy if exists orchard_spiritual_bible_read on public.orchard_spiritual_bible;
create policy orchard_spiritual_bible_read on public.orchard_spiritual_bible for select to authenticated using (public.orchard_is_member(family_id));
revoke all on public.orchard_spiritual_bible from anon, authenticated;
grant select on public.orchard_spiritual_bible to authenticated;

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

  delete from public.orchard_spiritual_bible where family_id = fid and child_id = cid;
  insert into public.orchard_spiritual_bible (family_id, child_id, kind, item_id, book, chapter, reference, status, date, detail)
  select fid, cid, e->>'kind', left(e->>'id', 60), left(coalesce(e->>'book', ''), 40), case when (e->>'chapter') ~ '^[0-9]{1,3}$' then (e->>'chapter')::int end, left(coalesce(e->>'ref', e->>'label', ''), 120), left(e->>'status', 40), public.orchard_date(coalesce(e->>'date', e->>'start')), e
  from jsonb_array_elements(coalesce(p->'bible','[]')) e where e->>'id' is not null and e->>'kind' in ('verse','plan','read') on conflict do nothing;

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
    'bible', (select jsonb_build_object('passages', count(*) filter (where kind = 'verse'), 'memorised', count(*) filter (where kind = 'verse' and status = 'Memorised'), 'plans', count(*) filter (where kind = 'plan'), 'chaptersRead', count(distinct book || ' ' || chapter) filter (where kind = 'read')) from public.orchard_spiritual_bible where family_id = (select family_id from fam) and child_id = p_child),
    'giving', (select jsonb_build_object('count', count(*), 'thisYear', coalesce(sum(amount) filter (where date >= date_trunc('year', current_date)), 0), 'total', coalesce(sum(amount), 0)) from public.orchard_spiritual_giving where family_id = (select family_id from fam) and child_id = p_child));
$$;
revoke all on function public.orchard_spiritual_overview(text) from public, anon;
grant execute on function public.orchard_spiritual_overview(text) to authenticated;
